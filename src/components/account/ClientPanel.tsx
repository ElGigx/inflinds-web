"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, useSyncExternalStore } from "react";
import { MEREZ_API, PORTAL_PARTNER } from "@/lib/merez";
import { dueRows, matchCertificates, shortDay, type CertificatePage, type CompanyPage, type Dues } from "@/lib/client/certificates";
import { readAssistant } from "@/lib/client/assistant";
import { returningTopUp } from "@/lib/client/credits";
import { accountSection, captured, classifyAccount, withoutEntryParams, type AccountSection } from "@/lib/client/entry";
import type { PanelTheme } from "@/lib/client/brand";
import { businessTheme, INFLINDS_THEME, waitingTheme } from "@/lib/client/brand-inflinds";
import { changesProblem, CHANGES_MAX, waitOf } from "@/lib/client/projects";
import { fileLink } from "@/lib/client/request-types";
import { joinWorks } from "@/lib/client/works";
import { keepPlace, readPlace, resumePlace, writePlace, type Place } from "@/lib/client/place";
import { attention, navEntries, partnerText, searchNames, searchPanel, serviceLook, type AttentionTarget, type Found, type NavEntry, type PanelTab } from "@/lib/client/panel";
import { areaOf, barEntries, countOpening, createOptions, dailyRank, destinations, homeGroups, menuItems, onlyService, readPrefs, writePrefs, type HomeEntry, type Prefs, type Store } from "@/lib/client/panel-bar";
import { activeKey, customerName, quoteName, quotesPath, readParts, tabAllowed, type Customer, type CustomerPage, type QuotePage } from "@/lib/client/work-parts";
import { underDocument } from "@/lib/client/documents";
import { capitalized, chooseSite, endedText, linkEnded, products, readIncluded, returnedPayment, troubled, type Link, type LinkedService, type Overview, type ProjectStart, type RequestRow } from "@/lib/client/rules";
import { ApiError, createClient, type Client, type Outcome, type PendingLink } from "@/lib/client/session";
import AccountArea from "./AccountArea";
import Bell from "./Bell";
import Certificates from "./Certificates";
import Companies from "./Companies";
import Composer, { NoBalance } from "./Composer";
import Notices, { type Notice } from "./Notices";
import { balanceNotice } from "@/lib/client/credits";
import Tools from "./Tools";
import { isPinned, railExtras } from "@/lib/client/panel-bar";
import { mergeFound, toolSections, type Tool } from "@/lib/client/composer";
import Conversation from "./Conversation";
import DocumentView from "./DocumentView";
import Customers from "./Customers";
import Home from "./Home";
import HomeApps from "./HomeApps";
import MerezDock from "./MerezDock";
import { FrameContext } from "./work-shared";
import { layout, type Asked } from "@/lib/client/layout";
import Plus from "./Plus";
import InvitationCard from "./Invitation";
import { Guest } from "./Outside";
import { useRequestTalk } from "./NewRequest";
import { errorText, Icon, Loading, Modal, Problem, useResource, type PanelAccess } from "./parts";
import Inventory from "./Inventory";
import Payments from "./Payments";
import Quotes from "./Quotes";
import Requests, { type RequestView } from "./Requests";
import Shell, { type MenuData } from "./Shell";
import Thread from "./Thread";
import { useAssistant } from "./useAssistant";
import { useSettled } from "./work-shared";
import { levelView, type StockPage } from "@/lib/client/inventory";
import VerifyEmail from "./VerifyEmail";
import Work, { useProjectList, useProjects, type WriteTarget } from "./Work";
import Today from "./Today";
import ServiceLinks from "./ServiceLinks";
import { TradeHome, TradeToday } from "./Trade";
import { inService, isTrade, leadPart, providerDue, panelAddress, scopeParts, tradeMenu } from "@/lib/client/panel-mode";
import "./panel.css";

type Tab = PanelTab;

const PAY_POLL_MS = 4000;
const PAY_POLL_TRIES = 15;
const PLACE_KEY = "inflinds.client.place";
const DRAFT_KEY = "client-panel-draft";
const WORK_ENTRY: NavEntry = { key: "work", label: "Trabajo", icon: "work" };
const PREFS_STORE: Store = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

interface Person {
  name: string;
  email: string;
  linked: LinkedService[];
  unverified: boolean;
}

interface Business {
  site_id: number;
  name: string | null;
  link?: Link | null;
  role?: string;
  brand?: unknown;
  panel_url?: unknown;
}

let opening: Promise<Outcome> | null = null;

function once(client: Client): Promise<Outcome> {
  opening ??= client.open().finally(() => {
    window.setTimeout(() => {
      opening = null;
    }, 0);
  });
  return opening;
}

async function identityPerson(client: Client): Promise<Person | null> {
  const token = client.accountToken();
  if (!token) return null;
  const reply = await client.reply("/identity/account", "GET", undefined, token);
  if (reply.status !== 200) return null;
  const account = (reply.data.account ?? {}) as { name?: string; email?: string; email_verified?: boolean };
  return { name: account.name ?? "", email: account.email ?? "", linked: (reply.data.services as LinkedService[] | undefined) ?? [], unverified: account.email_verified === false };
}

function Confirming({ access, base, payKey, onDone }: { access: PanelAccess; base: string; payKey: string; onDone: () => void }) {
  const [state, setState] = useState<"checking" | "paid" | "review" | "unseen">("checking");
  const { client } = access;

  useEffect(() => {
    let alive = true;
    let timer = 0;
    let tries = 0;
    const check = async () => {
      tries += 1;
      try {
        const reply = await client.portal<{ status: string }>(`${base}/pay/status?key=${encodeURIComponent(payKey)}`);
        if (!alive) return;
        const result = returnedPayment(reply.status);
        if (result === "paid" || result === "review") {
          client.forgetPayment();
          setState(result);
          return onDone();
        }
        if (result === "unknown") {
          client.forgetPayment();
          return setState("unseen");
        }
      } catch {
        if (alive) setState("unseen");
        return;
      }
      if (tries >= PAY_POLL_TRIES) {
        client.forgetPayment();
        return setState("unseen");
      }
      timer = window.setTimeout(() => void check(), PAY_POLL_MS);
    };
    void check();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [client, base, payKey, onDone]);

  return (
    <div className={state === "paid" ? "band good" : "band"} role="status">
      {state === "checking" ? "Estamos confirmando tu pago…" : null}
      {state === "paid" ? "Pago recibido. Gracias. Tu comprobante está en Pagos." : null}
      {state === "review" ? "Tu pago está en revisión. Te avisamos por el chat." : null}
      {state === "unseen" ? "Todavía no vemos tu pago. Si ya lo hiciste, se refleja en unos minutos; si no, escríbenos por el chat." : null}
    </div>
  );
}

const LISTS = ["customers", "quotes", "certificates", "companies", "inventory"];
const windowWidth = () => document.documentElement.clientWidth;
function watchWidth(changed: () => void) {
  window.addEventListener("resize", changed);
  return () => window.removeEventListener("resize", changed);
}

const GROUP_ICONS = { sell: "money", publish: "globe", run: "box", assist: "chat", service: "service" } as const;

function readDraft(stored: string | null, who: string): { chat: string; field: string } {
  try {
    const [owner, chat, field] = JSON.parse(stored ?? "[]") as unknown[];
    if (owner === who) return { chat: typeof chat === "string" ? chat : "", field: typeof field === "string" ? field : "" };
  } catch {
    return { chat: "", field: "" };
  }
  return { chat: "", field: "" };
}

export default function ClientPanel({ theme = INFLINDS_THEME, fonts, address = false, accountHome = "" }: { theme?: PanelTheme; fonts?: Record<string, string>; address?: boolean; accountHome?: string }) {
  const [partner, setPartner] = useState("");
  const entered = useRef(false);
  const [client, setClient] = useState<Client | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [round, setRound] = useState(0);
  const [identity, setIdentity] = useState<Person | null>(null);
  const [portalUser, setPortalUser] = useState<{ name: string; email: string } | null>(null);
  const [businesses, setBusinesses] = useState<Business[] | null>(null);
  const [siteId, setSiteId] = useState<number | null>(null);
  const [bootError, setBootError] = useState("");
  const [welcome, setWelcome] = useState(false);
  const [returning, setReturning] = useState<{ key: string; siteId: number | null } | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [section, setSection] = useState<AccountSection | null>(null);
  const [requestView, setRequestView] = useState<RequestView>({ kind: "list" });
  const [draft, setDraft] = useState("");
  const written = useRef("");
  const typed = useRef("");
  const keepTyped = useCallback((text: string) => {
    typed.current = text;
  }, []);
  const [carried, setCarried] = useState("");
  useEffect(() => {
    written.current = draft;
  }, [draft]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [chatVersion, setChatVersion] = useState(0);
  const [focusTarget, setFocusTarget] = useState("");
  const [target, setTarget] = useState<WriteTarget | null>(null);
  const [aims, setAims] = useState<Record<string, string>>({});
  const [openWork, setOpenWork] = useState<number | null>(null);
  const [item, setItem] = useState<number | "new" | null>(null);
  const [placed, setPlaced] = useState(false);
  const wantedSite = useRef<number | null>(null);
  const holder = useRef<string | null>(null);
  const who = useRef<string | null>(null);

  const goPlace = useCallback((place: Place) => {
    setSection(place.section);
    setTab(place.tab);
    setRequestView(place.request === "new" ? { kind: "new" } : place.request ? { kind: "open", id: place.request } : { kind: "list" });
    setOpenWork(place.work);
    setItem(place.item ?? null);
  }, []);

  const leave = useCallback((url: string) => {
    const saved = keepPlace(window.location.search, who.current);
    if (saved) window.sessionStorage.setItem(PLACE_KEY, saved);
    if (who.current !== null && (written.current.trim() || typed.current.trim())) window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify([who.current, written.current, typed.current]));
    window.location.replace(url);
  }, []);

  const authLost = useCallback(() => {
    holder.current = null;
    setOutcome(null);
    setBusinesses(null);
    setRound((value) => value + 1);
  }, []);

  useEffect(() => {
    const instance = createClient({
      api: MEREZ_API.replace(/\/$/, ""),
      partner: PORTAL_PARTNER,
      origin: window.location.origin,
      fetch: window.fetch.bind(window),
      session: window.sessionStorage,
      local: window.localStorage,
    });
    const search = window.location.search;
    const route = classifyAccount(search);
    if (route !== "panel") {
      window.location.replace(`/login/${search}`);
      return;
    }
    const entry = captured(search);
    instance.keepEntry(entry.claim, entry.access);
    const wanted = accountSection(search);
    const clean = withoutEntryParams(search);
    if (clean !== search) window.history.replaceState(window.history.state, "", `${window.location.pathname}${clean}`);
    const place = readPlace(window.location.search);
    if (place.section) window.history.replaceState(window.history.state, "", `${window.location.pathname}${writePlace(window.location.search, place)}`);
    wantedSite.current = place.site;
    queueMicrotask(() => {
      setSection(wanted ?? place.section);
      setTab(place.tab);
      setRequestView(place.request === "new" ? { kind: "new" } : place.request ? { kind: "open", id: place.request } : { kind: "list" });
      setOpenWork(place.work);
      setItem(place.item ?? null);
      setClient(instance);
    });
  }, []);

  useEffect(() => {
    if (!client) return;
    let alive = true;
    void identityPerson(client).then((who) => {
      if (alive) setIdentity(who);
    });
    return () => {
      alive = false;
    };
  }, [client, round]);

  useEffect(() => {
    if (!client) return;
    let alive = true;
    if (client.portalToken()) entered.current = true;
    void (async () => {
      const result = await once(client);
      if (!alive) return;
      if (result.kind === "signin") return leave(entered.current ? "/login/?closed=1" : "/login/");
      if (address && result.kind === "down" && result.status === 0 && entered.current) return leave("/login/?closed=1");
      if (result.kind === "ready") {
        try {
          const me = await client.portal<{ user: { name: string; email: string }; partner?: { name?: unknown }; businesses: Business[] }>("/me");
          if (!alive) return;
          const paying = client.returningPayment();
          if (who.current !== null && who.current !== me.user.email) {
            setDraft("");
            setCarried("");
            typed.current = "";
            setAims({});
            setTarget(null);
            setOpenWork(null);
            setItem(null);
            setRequestView({ kind: "list" });
          }
          who.current = me.user.email;
          const unsent = readDraft(window.sessionStorage.getItem(DRAFT_KEY), me.user.email);
          window.sessionStorage.removeItem(DRAFT_KEY);
          if (unsent.chat) setDraft(unsent.chat);
          if (unsent.field) {
            typed.current = unsent.field;
            setCarried(unsent.field);
          }
          const resumed = resumePlace(window.sessionStorage.getItem(PLACE_KEY), me.user.email);
          window.sessionStorage.removeItem(PLACE_KEY);
          if (resumed && writePlace("", { ...readPlace(window.location.search), site: null }) === "") {
            wantedSite.current = resumed.site;
            goPlace(resumed);
          }
          setPortalUser(me.user);
          setPartner(typeof me.partner?.name === "string" ? me.partner.name.trim() : "");
          setBusinesses(me.businesses);
          setSiteId((current) => chooseSite(me.businesses, current, paying?.siteId ?? wantedSite.current));
          setReturning(paying);
          if (result.welcome) setWelcome(true);
        } catch (failure) {
          if (!alive) return;
          setBootError(errorText(failure));
        }
      }
      holder.current = client.holder();
      setOutcome(result);
    })();
    return () => {
      alive = false;
    };
  }, [client, round, address, leave, goPlace]);

  useEffect(() => {
    if (!client) return;
    const check = () => {
      if (document.hidden || holder.current === null || holder.current === client.holder()) return;
      setOutcome(null);
      setBusinesses(null);
      window.location.reload();
    };
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [client]);

  const goTab = useCallback((next: Tab) => {
    setTab(next);
    setSection(null);
    setItem(null);
    if (next !== "work") setTarget(null);
    setSendError("");
    window.scrollTo(0, 0);
  }, []);

  const many = (businesses?.length ?? 0) > 1;
  const settled = outcome?.kind === "ready" && businesses !== null;

  useEffect(() => {
    if (!client || !settled) return;
    const next = writePlace(window.location.search, {
      tab,
      section,
      request: requestView.kind === "new" ? "new" : requestView.kind === "open" ? requestView.id : null,
      work: openWork,
      item,
      site: many ? siteId : null,
    });
    if (next !== window.location.search) {
      const url = `${window.location.pathname}${next}`;
      const before = readPlace(window.location.search);
      const created = (before.request === "new" && requestView.kind === "open") || (before.item === "new" && typeof item === "number");
      if (!placed || created) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
    }
    if (!placed) queueMicrotask(() => setPlaced(true));
  }, [client, settled, placed, tab, section, requestView, openWork, item, many, siteId]);

  useEffect(() => {
    const back = () => {
      if (underDocument()) return;
      const place = readPlace(window.location.search);
      goPlace(place);
      setTarget(null);
      setSendError("");
      if (place.site !== null && place.site !== siteId && businesses?.some((entry) => entry.site_id === place.site)) {
        setSiteId(place.site);
        setDraft("");
        setAims({});
      }
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [siteId, businesses, goPlace]);

  useEffect(() => {
    if (!settled || !section) return;
    const navigation = (window as unknown as { navigation?: EventTarget }).navigation;
    const restore = (event: Event) => {
      if ((event as Event & { navigationType?: string }).navigationType !== "replace" || readPlace(window.location.search).section) return;
      const next = writePlace(window.location.search, { tab: "home", section, request: null, work: null, site: many ? siteId : null });
      window.history.replaceState(null, "", `${window.location.pathname}${next}`);
    };
    navigation?.addEventListener("currententrychange", restore);
    return () => navigation?.removeEventListener("currententrychange", restore);
  }, [settled, section, many, siteId]);

  const retry = useCallback(() => {
    setBootError("");
    setOutcome(null);
    setRound((value) => value + 1);
  }, []);

  if (!client) {
    return (
      <Shell theme={!address && theme.wordmark ? waitingTheme(theme) : theme} menu={null}>
        <Loading />
      </Shell>
    );
  }

  const access: PanelAccess = { client, authLost };

  async function logout() {
    window.sessionStorage.removeItem(PLACE_KEY);
    window.sessionStorage.removeItem(DRAFT_KEY);
    await client?.signOut();
    window.location.replace("/login/");
  }

  const openAccount = (next: AccountSection) => {
    setSection(next);
    window.scrollTo(0, 0);
  };

  const signedIn = client.accountToken() !== null && !(outcome?.kind === "ready" && client.openedByAccess());
  const person: Person | null = signedIn && identity ? identity : portalUser ? { ...portalUser, linked: [], unverified: false } : null;
  const accountSections: [AccountSection, string][] = signedIn
    ? [
        ["profile", "Perfil"],
        ["security", "Seguridad"],
        ["services", "Servicios vinculados"],
      ]
    : [["security", "Seguridad"]];

  return (
    <Panel
      key={portalUser?.email ?? ""}
      theme={partner ? { ...theme, provider: partner } : theme}
      fonts={fonts}
      central={address ? accountHome : null}
      access={access}
      signer={portalUser?.name ?? ""}
      target={target}
      setTarget={(next) => {
        setTarget(next);
        setSendError("");
      }}
      aims={aims}
      setAim={(key, value) => setAims((previous) => ({ ...previous, [key]: value }))}
      openWork={openWork}
      item={item}
      setItem={(value) => {
        setItem(value);
        window.scrollTo(0, 0);
      }}
      setOpenWork={(id) => {
        setOpenWork(id);
        setTarget(null);
        setSendError("");
        window.scrollTo(0, 0);
      }}
      outcome={outcome}
      bootError={bootError}
      person={person}
      businesses={businesses}
      siteId={siteId}
      setSiteId={(value) => {
        setSiteId(value);
        setRequestView({ kind: "list" });
        setDraft("");
        setAims({});
        setTarget(null);
        setOpenWork(null);
        setItem(null);
        setSendError("");
      }}
      welcome={welcome}
      closeWelcome={() => setWelcome(false)}
      returning={returning}
      tab={tab}
      setTab={goTab}
      section={section}
      openAccount={openAccount}
      accountSections={accountSections}
      signedIn={signedIn}
      requestView={requestView}
      setRequestView={setRequestView}
      draft={draft}
      setDraft={setDraft}
      carried={carried}
      keepTyped={keepTyped}
      sending={sending}
      setSending={setSending}
      sendError={sendError}
      setSendError={setSendError}
      chatVersion={chatVersion}
      bumpChat={() => setChatVersion((value) => value + 1)}
      focusTarget={focusTarget}
      setFocusTarget={setFocusTarget}
      retry={retry}
      logout={() => void logout()}
      resolve={(next) => {
        setOutcome(null);
        if (next.kind === "ready") return setRound((value) => value + 1);
        if (next.kind === "signin") return leave("/login/");
        setOutcome(next);
      }}
    />
  );
}

interface PanelProps {
  carried: string;
  keepTyped: (text: string) => void;
  theme: PanelTheme;
  fonts?: Record<string, string>;
  central: string | null;
  access: PanelAccess;
  signer: string;
  target: WriteTarget | null;
  setTarget: (target: WriteTarget | null) => void;
  aims: Record<string, string>;
  setAim: (key: string, value: string) => void;
  openWork: number | null;
  setOpenWork: (id: number | null) => void;
  item: number | "new" | null;
  setItem: (item: number | "new" | null) => void;
  outcome: Outcome | null;
  bootError: string;
  person: Person | null;
  businesses: Business[] | null;
  siteId: number | null;
  setSiteId: (value: number) => void;
  welcome: boolean;
  closeWelcome: () => void;
  returning: { key: string; siteId: number | null } | null;
  tab: Tab;
  setTab: (tab: Tab) => void;
  section: AccountSection | null;
  openAccount: (section: AccountSection) => void;
  accountSections: [AccountSection, string][];
  signedIn: boolean;
  requestView: RequestView;
  setRequestView: (view: RequestView) => void;
  draft: string;
  setDraft: (value: string) => void;
  sending: boolean;
  setSending: (value: boolean) => void;
  sendError: string;
  setSendError: (value: string) => void;
  chatVersion: number;
  bumpChat: () => void;
  focusTarget: string;
  setFocusTarget: (value: string) => void;
  retry: () => void;
  logout: () => void;
  resolve: (outcome: Outcome) => void;
}

function Consent({ access, pending, resolve, logout }: { access: PanelAccess; pending: PendingLink; resolve: (outcome: Outcome) => void; logout: () => void }) {
  const [busy, setBusy] = useState(false);

  return (
    <div className="list">
      <section className="next magenta">
        <h2>¿Vincular tu cuenta?</h2>
        <p className="mute">Solo esta vez, para mostrarte {pending.service === "tu área de cliente" ? "tu área de cliente" : `lo de ${pending.service}`}.</p>
        <dl className="facts">
          <div>
            <dt>Recibe</dt>
            <dd>Tu nombre y tu correo</dd>
          </div>
          <div>
            <dt>No recibe</dt>
            <dd>Tu contraseña ni tus otros servicios</dd>
          </div>
        </dl>
        <div className="foot">
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void access.client.decline(pending).then(resolve);
            }}
          >
            Ahora no
          </button>
          <button
            type="button"
            className="act"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void access.client.authorize(pending, "link").then(resolve);
            }}
          >
            Vincular
          </button>
        </div>
      </section>
      <button type="button" className="link" onClick={logout}>
        Cerrar sesión
      </button>
    </div>
  );
}

function Panel(props: PanelProps) {
  const { access, outcome, person, businesses, siteId, tab, section, requestView } = props;
  const host = props.theme;
  const provider = host.provider;
  const [confirmed, setConfirmed] = useState(0);
  const currentSite = useRef(siteId);
  useEffect(() => {
    currentSite.current = siteId;
  }, [siteId]);
  const ready = outcome?.kind === "ready" && businesses !== null && siteId !== null;
  const business = businesses?.find((entry) => entry.site_id === siteId);
  const member = business?.role === "member";
  const root = ready ? `/businesses/${siteId}` : null;
  const base = member ? null : root;
  const granted = useResource<{ panel: unknown; assistant?: unknown }>(access, member && root ? `${root}/panel` : null);
  const overview = useResource<{ overview: Overview }>(access, base);
  const requests = useResource<{ requests: RequestRow[] }>(access, base ? `${base}/requests` : null);
  const ended = linkEnded(business?.link);
  const shared = overview.error?.data.error === "shared_record" ? partnerText(overview.error.message, provider) : "";
  const live = ended || shared ? null : base;
  const reads = overview.data?.overview.extras;
  const projectsRoot = overview.data && reads?.projects !== false ? live : null;
  const starts = useResource<{ data: ProjectStart[] }>(access, projectsRoot ? `${projectsRoot}/project-starts` : null);

  const offered = useResource<unknown>(access, live && tab === "requests" && !section ? `${live}/request-types` : null);
  const included = readIncluded(offered.data);
  const works = useProjectList(access, projectsRoot);
  const projectRows = joinWorks(starts.data?.data ?? [], works.rows);
  const firstRunning = projectRows.find((work) => work.summary && ["active", "paused"].includes(work.summary.status));
  const projectIds = projectRows.flatMap((work) => (work.project && (!work.summary || work.summary.waiting_for_you || work === firstRunning || work.id === props.openWork || projectRows.length === 1) ? [work.project.id] : []));
  const projects = useProjects(access, live, projectIds);
  const openRow = projectRows.length === 1 ? projectRows[0] : projectRows.find((work) => work.id === props.openWork);
  const workLoading = works.rows === null && !openRow ? projects.loading : Boolean(openRow?.project && !projects.rows[openRow.project.id]);
  const [sought, setSought] = useState<{ site: number | null; text: string }>({ site: siteId, text: props.carried });
  const [changes, setChanges] = useState<string | null>(null);
  const writing = useRef(false);
  const approveWith = useRef<((code: string) => void) | null>(null);
  const listen = useCallback((run: ((code: string) => void) | null) => {
    approveWith.current = run;
  }, []);

  const asking = tab === "requests" && !section && requestView.kind === "new";
  const reloadProjects = projects.reload;
  const reloadOverview = overview.reload;
  const reloadRequests = requests.reload;
  const reloadStarts = starts.reload;
  const reloadWorks = works.reload;
  const reloadGranted = granted.reload;
  const refresh = useCallback(() => {
    reloadOverview();
    reloadRequests();
    reloadStarts();
    reloadWorks();
    reloadProjects();
    reloadGranted();
  }, [reloadOverview, reloadRequests, reloadStarts, reloadWorks, reloadProjects, reloadGranted]);

  const setRequestView = props.setRequestView;
  const setTab = props.setTab;
  const flow = useRequestTalk(access, base, asking, (id) => {
    refresh();
    setRequestView({ kind: "open", id });
    window.scrollTo(0, 0);
  });

  const lost = !ended && [overview.error, requests.error, starts.error].some((failure) => failure?.data.error === "link_ended");
  const reread = props.retry;
  useEffect(() => {
    if (lost) reread();
  }, [lost, reread]);

  const view = overview.data?.overview ?? null;
  const requestRows = requests.data?.requests ?? [];
  const worksFailed = troubled(starts.error) || works.failed;

  const focusTarget = props.focusTarget;
  const setFocusTarget = props.setFocusTarget;
  useEffect(() => {
    if (!focusTarget || (tab !== "home" && tab !== "service") || section || !view) return;
    const node = document.getElementById(focusTarget);
    if (!node) return;
    node.scrollIntoView({ block: "center" });
    node.focus({ preventScroll: true });
    setFocusTarget("");
  }, [focusTarget, tab, section, view, setFocusTarget, requests.loading, starts.loading, works.loading, projects.loading]);

  const goHome = () => {
    props.setTab("home");
    refresh();
  };

  const siteInAddress = (businesses?.length ?? 0) > 1 ? siteId : null;
  const redirect = useCallback(
    (to: Tab) => {
      const next = writePlace(window.location.search, { tab: to, section: null, request: null, work: null, site: siteInAddress });
      window.history.replaceState(null, "", `${window.location.pathname}${next}`);
      setTab(to);
    },
    [setTab, siteInAddress],
  );

  const shownTab: Tab = ended && tab !== "payments" && tab !== "requests" ? "payments" : tab;
  const closed = Boolean(shared) && props.central !== null;
  const served = ended || shared ? null : readParts(member ? granted.data?.panel : view?.panel);
  const scope = scopeParts(served, { address: props.central !== null, member });
  const ownPanel = props.central === null && !ended && !shared ? panelAddress(business?.panel_url) : null;
  const assisted = member && !scope.cut && readAssistant(granted.data?.assistant) !== null;
  const parts = assisted && scope.parts ? [...scope.parts, { key: "chat" as const, label: "Chat", position: scope.parts.length + 1 }] : scope.parts;
  const entries = navEntries({ ready, ended, closed, parts: member ? (parts ?? []) : parts });
  const trade = ready && !closed && !ended && !shared && scope.mode === "trade";
  const homeTab: Tab = trade && !member ? "service" : "home";
  const known = ready && !ended && !shared && (member ? granted.data !== null : view !== null);
  const holds = (key: Tab) => entries.some((entry) => entry.key === key);
  const custom = holds("customers") || holds("quotes") || holds("certificates") || holds("companies") || holds("inventory") || holds("service");
  const retired = known && !section && !member && !trade && shownTab === "service";
  const first = entries[0]?.key;
  const daily = shownTab === "today" || shownTab === "home";
  const lostPart = known && !section && first !== undefined && !daily && !tabAllowed(entries, shownTab);
  useEffect(() => {
    if (lostPart) redirect(ended ? first : "home");
  }, [lostPart, ended, first, redirect]);
  useEffect(() => {
    if (retired) redirect("home");
  }, [retired, redirect]);

  const offeredParts = !ended && !member && !shared && entries.length > 0 && projectRows.length > 0 ? [...entries, WORK_ENTRY] : entries;
  const reachable = ended ? entries : destinations(offeredParts, member);
  const owner = `${person?.email ?? ""}:${siteId}`;
  const [kept, setKept] = useState<{ owner: string; prefs: Prefs } | null>(null);
  const own: Prefs = kept?.owner === owner ? kept.prefs : readPrefs(PREFS_STORE, person?.email ?? "", siteId);
  const prefer = (patch: Partial<Prefs>) => {
    const next = { ...own, ...patch };
    writePrefs(PREFS_STORE, person?.email ?? "", siteId, next);
    setKept({ owner, prefs: next });
  };
  const bar = barEntries(offeredParts, { ended, member, third: own.third });
  const third = ended ? undefined : bar[2]?.key;
  const [choosing, setChoosing] = useState(false);
  const [split, setSplit] = useState(false);
  const [aside, setAside] = useState<string | null>(null);
  const [talkOpen, setTalking] = useState(false);
  const [peeked, setPeeked] = useState(false);
  const peekTimer = useRef(0);
  const showPeek = useCallback(() => {
    window.clearTimeout(peekTimer.current);
    setPeeked(true);
  }, []);
  const hidePeek = useCallback(() => {
    window.clearTimeout(peekTimer.current);
    peekTimer.current = window.setTimeout(() => setPeeked(false), 180);
  }, []);
  const closePeek = useCallback(() => {
    window.clearTimeout(peekTimer.current);
    setPeeked(false);
  }, []);
  const [turn, setTurn] = useState<{ key: string; value: Asked } | null>(null);
  const width = useSyncExternalStore(watchWidth, windowWidth, () => 0);
  const desk = width >= 768;
  const counting = useResource<{ total: number; balance_notice?: unknown }>(access, root && known ? `${root}/today` : null);
  const unread = useResource<{ total: number }>(access, root && known && !member ? `${root}/messages/unread` : null);
  const counted = useResource<CustomerPage>(access, root && holds("customers") ? `${root}/customers?per_page=1` : null);
  const quoted = useResource<QuotePage>(access, root && holds("quotes") ? `${root}/quotes?per_page=1` : null);
  const certificates = useResource<CertificatePage>(access, root && holds("certificates") ? `${root}/certificates` : null);
  const dues = useResource<Dues>(access, root && holds("certificates") ? `${root}/certificates/expirations` : null);
  const companies = useResource<CompanyPage>(access, root && (holds("certificates") || holds("companies")) ? `${root}/companies` : null);
  const stocked = useResource<StockPage>(access, root && trade && holds("inventory") ? `${root}/inventory?per_page=100` : null);
  const sentQuotes = useResource<QuotePage>(access, root && trade && holds("quotes") ? `${root}/quotes?status=sent&per_page=3` : null);
  const waitingPeople = useResource<CustomerPage>(access, root && trade && holds("customers") ? `${root}/customers?attention=unattended&per_page=5` : null);
  const certified = () => {
    certificates.reload();
    dues.reload();
    companies.reload();
  };
  const lastShown = useRef<string | null>(null);
  const reloadCounted = counted.reload;
  const reloadQuoted = quoted.reload;
  const reloadStocked = stocked.reload;
  const reloadSent = sentQuotes.reload;
  const reloadWaiting = waitingPeople.reload;
  const reloadCertificates = certificates.reload;
  const reloadDues = dues.reload;
  useEffect(() => {
    if (!trade) return;
    const before = lastShown.current;
    lastShown.current = shownTab;
    if (before === null || before === shownTab || (shownTab !== "home" && shownTab !== "today")) return;
    reloadCounted();
    reloadQuoted();
    reloadStocked();
    reloadSent();
    reloadWaiting();
    reloadCertificates();
    reloadDues();
  }, [trade, shownTab, reloadCounted, reloadQuoted, reloadStocked, reloadSent, reloadWaiting, reloadCertificates, reloadDues]);
  const [attached, setAttached] = useState<{ site: number | null; file: File } | null>(null);
  const file = attached?.site === siteId ? attached.file : null;
  const [chatWith, setChatWith] = useState<"merez" | "provider">("merez");
  const [asked, setAsked] = useState(props.carried);

  useEffect(() => {
    if (!file || !asking || flow.busy || flow.ask?.kind !== "question" || flow.ask.question.kind !== "file") return;
    queueMicrotask(() => {
      setAttached(null);
      void flow.attach(file);
    });
  }, [file, asking, flow]);

  const [lenses, setLenses] = useState<{ site: number | null; customers: string; quotes: string; certificates: string }>({ site: siteId, customers: "", quotes: "", certificates: "" });
  const lens = lenses.site === siteId ? lenses : { site: siteId, customers: "", quotes: "", certificates: "" };
  const [edited, setEdited] = useState<string | null>(null);
  const recordKey = `${siteId}:${tab}:${props.item}`;
  const editing = edited === recordKey;
  const [seed, setSeed] = useState<{ site: number | null; customer: Customer } | null>(null);
  const openRecord = (to: "customers" | "quotes" | "certificates" | "companies" | "inventory", item: number | "new") => {
    props.setTab(to);
    props.setItem(item);
  };
  const setLens = (to: "customers" | "quotes" | "certificates", value: string) => setLenses({ ...lens, [to]: value });
  const quoteFor = (customer: Customer) => {
    setSeed({ site: siteId, customer });
    openRecord("quotes", "new");
  };

  const lostSection = ready && ended && !section && tab !== "payments" && tab !== "requests";
  const lostWork = ready && !section && tab === "work" && !ended && (Boolean(shared) || (!starts.loading && !works.loading && !worksFailed && projectRows.length === 0));
  const lostAccount = ready && section !== null && (section === "team" ? member || ended || Boolean(shared) : section !== "security" && !props.signedIn);
  useEffect(() => {
    if (lostSection) redirect("payments");
    else if (lostWork || lostAccount) redirect("home");
  }, [lostSection, lostWork, lostAccount, redirect]);

  const openRequest = (id: number) => {
    props.setTab("requests");
    props.setRequestView({ kind: "open", id });
  };

  const newRequest = (text = "") => {
    if (text) {
      if (flow.started) flow.meet(text);
      else flow.begin(text, true);
    }
    props.setTab("requests");
    props.setRequestView({ kind: "new" });
  };

  const toChat = (text: string) => {
    setChatWith("provider");
    flow.reset();
    props.setRequestView({ kind: "list" });
    props.setTab("chat");
    props.setDraft(text);
    if (base) void send(`${base}/messages`, text);
  };

  const openWork = (id: number) => {
    props.setOpenWork(id);
    props.setTab("work");
  };

  const target = tab === "work" && !section ? props.target : null;
  const aimKey = target ? (target.kind === "material" ? `material-${target.id}` : `${target.kind}-${target.stage.id}`) : "";
  const written = asking ? flow.text : aimKey ? (props.aims[aimKey] ?? "") : props.draft;
  const rewrite = (value: string) => (aimKey ? props.setAim(aimKey, value) : props.setDraft(value));
  const aim = (next: WriteTarget | null) => {
    props.setTarget(next);
    if (next) requestAnimationFrame(() => document.getElementById("msg")?.focus());
  };

  const chatPath = base ? `${base}/messages` : null;

  async function send(path: string, text: string, body: Record<string, string> = { body: text }) {
    if (writing.current) return;
    writing.current = true;
    const from = currentSite.current;
    props.setSending(true);
    props.setSendError("");
    try {
      if (file && path === chatPath) {
        const form = new FormData();
        form.set("body", text);
        form.set("files[]", file);
        await access.client.upload(path, form, () => undefined);
        setAttached(null);
      } else await access.client.portal(path, "POST", body);
      if (currentSite.current !== from) return;
      rewrite("");
      if (target) {
        props.setTarget(null);
        return refresh();
      }
      props.bumpChat();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return access.authLost();
      if (currentSite.current !== from) return;
      const refused = target?.kind === "material" && target.format === "file" && failure instanceof ApiError && failure.status === 422;
      props.setSendError(refused ? "No pudimos recibir ese enlace. Revisa que abra o mándalo por el chat." : errorText(failure));
    } finally {
      writing.current = false;
      props.setSending(false);
    }
  }

  const threadPath = !base || section ? null : tab === "chat" ? `${base}/messages` : tab === "requests" && requestView.kind === "open" ? `${base}/requests/${requestView.id}/messages` : null;

  function write(event?: FormEvent) {
    event?.preventDefault();
    if (asking) return flow.say();
    const text = written.trim();
    const carried = Boolean(file) && threadPath === chatPath && !target;
    if ((!text && !carried) || props.sending) return;
    if (target?.kind === "changes") {
      const problem = changesProblem(text);
      props.setSendError(problem ?? "");
      return problem ? undefined : setChanges(text);
    }
    if (target?.kind === "code") {
      const code = text.replace(/[\s-]/g, "");
      if (!/^\d{6}$/.test(code)) return props.setSendError("El código tiene 6 números.");
      return approveWith.current?.(code);
    }
    if (target?.format === "file" && base) {
      const url = fileLink(text);
      if (!url) return props.setSendError("Pega un enlace completo, empezando por https://");
      return void send(`${base}/project-materials/${target.id}`, text, { url });
    }
    if (target && base) return void send(`${base}/project-materials/${target.id}`, text, target.format === "link" ? { url: text } : { text });
    if (threadPath) return void send(threadPath, text);
    newRequest(text);
  }

  const spoken = useAssistant(access, member ? root : live, scope.cut ? undefined : member ? granted.data?.assistant : view?.assistant, refresh, section ? null : { key: shownTab, ...(typeof props.item === "number" ? { id: props.item } : {}) });
  const talk = {
    ...spoken,
    seeAll: (kind: string, state: string) => {
      const list = kind === "quote" ? "quotes" : "certificates";
      goTo(list);
      setLens(list, state);
    },
  };
  const merezOn = tab === "chat" && !section && talk.assistant !== null && (member || talk.mode === "talk" || talk.said.length > 0);
  const withMerez = merezOn && (member || chatWith === "merez");
  const [payScope, setPayScope] = useState(() => (returningTopUp(window.localStorage) ? "credits" : "due"));
  const recharge = () => {
    setPayScope("credits");
    goTo("payments");
  };
  const teamRoot = ready && !member && !ended && !shared ? root : null;
  const composing = ready && !section && !ended && !closed && !withMerez && (asking || target !== null || threadPath !== null);

  const hint = asking ? flow.hint : target?.kind === "changes" ? "Un cambio por línea" : target?.kind === "code" ? "Código de 6 números" : target ? (target.format === "text" ? "Escribe la información" : "https://") : threadPath ? "Escribe tu mensaje" : "Escríbenos qué necesitas";
  const limit = asking ? flow.limit : target?.kind === "changes" || (target?.kind === "material" && target.format !== "text") ? CHANGES_MAX : target?.kind === "code" ? 12 : target ? 5000 : 4000;
  const multiline = target?.kind === "changes" || (target?.kind === "material" && target.format === "text");

  const composer = composing ? (
    <div className="composer">
      {target ? (
        <div className="aim">
          <span className="clip">{target.kind === "changes" ? `Cambios de «${target.stage.name}»` : target.kind === "code" ? `Código para aprobar «${target.stage.name}»` : target.label}</span>
          {target.kind !== "code" && written.length > limit * 0.8 ? (
            <span className="small">
              {written.length} de {limit}
            </span>
          ) : null}
          <button type="button" className="icon-btn" aria-label="Dejar de escribir esto" onClick={() => aim(null)}>
            <Icon name="close" />
          </button>
        </div>
      ) : null}
      {props.sendError ? (
        <p className="error" role="alert">
          {props.sendError}
        </p>
      ) : null}
      {threadPath && !target ? <p className="to mute small">Para {provider}</p> : null}
      {asking && file ? (
        <p className="topup held">
          <span>{flow.ask?.kind === "note" || flow.ask?.kind === "review" ? `Esta solicitud no recibe archivos: «${file.name}» no se envió. Puedes pegar un enlace.` : `«${file.name}» se adjunta cuando la solicitud lo pida.`}</span>
          <button type="button" className="link" onClick={() => setAttached(null)}>
            Quitar
          </button>
        </p>
      ) : null}
      {!asking && !target && file && threadPath === chatPath ? (
        <p className="topup held">
          <span>{`«${file.name}» va con tu mensaje.`}</span>
          <button type="button" className="link" onClick={() => setAttached(null)}>
            Quitar
          </button>
        </p>
      ) : null}
      <form className="write" onSubmit={write}>
        <label className="sr" htmlFor="msg">
          {target ? (target.kind === "changes" ? `Tus cambios de ${target.stage.name}` : target.kind === "code" ? `Código para aprobar ${target.stage.name}` : target.label) : hint}
        </label>
        <textarea
          id="msg"
          rows={1}
          maxLength={limit}
          inputMode={target?.kind === "code" ? "numeric" : undefined}
          autoComplete={target?.kind === "code" ? "one-time-code" : undefined}
          value={written}
          placeholder={hint}
          aria-describedby={asking ? "asked" : undefined}
          onChange={(event) => (asking ? flow.write(event.target.value) : rewrite(event.target.value))}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || multiline || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            write();
          }}
        />
        <button type="submit" className={threadPath ? "send go" : "send"} aria-label={asking ? "Responder" : "Enviar"} disabled={props.sending || (asking && flow.busy)}>
          <Icon name="send" />
        </button>
      </form>
    </div>
  ) : undefined;

  const goTo = (key: Tab) => {
    setMode("ask");
    setSummon(0);
    if (ready && key !== "today" && key !== "home") countOpening(PREFS_STORE, person?.email ?? "", siteId, key);
    props.setTab(key);
    setSeed(null);
    setEdited(null);
    setSought({ site: siteId, text: "" });
    setAttached(null);
    counted.reload();
    quoted.reload();
    counting.reload();
    unread.reload();
    certified();
    stocked.reload();
    sentQuotes.reload();
    waitingPeople.reload();
    if (key === "requests") props.setRequestView({ kind: "list" });
    if (key === "work" && !target) props.setOpenWork(null);
    if (key !== "chat") refresh();
  };

  const showService = (key: string) => {
    goTo(homeTab);
    props.setFocusTarget(`service-${key}`);
  };

  const openTarget = (to: AttentionTarget | Found["target"]) => {
    setSought({ site: siteId, text: "" });
    if (to.kind === "customers" || to.kind === "quotes" || to.kind === "certificates" || to.kind === "companies" || to.kind === "inventory") return openRecord(to.kind, to.id);
    if (to.kind === "request") return openRequest(to.id);
    if (to.kind === "work") return openWork(to.id);
    if (to.kind === "service") return showService(to.key);
    goTo("payments");
  };

  const canAsk = ready && !ended && !shared;
  const canQuote = Boolean(quoted.data?.can?.create);
  const offeredServices = ended || member ? [] : (view?.services ?? []);
  const chosenItems = menuItems(reachable, third, offeredServices, own);
  const items = trade ? { ...chosenItems, parts: tradeMenu(chosenItems.parts, !member) } : chosenItems;
  const listedChoices = trade ? reachable.filter((entry) => !inService(entry.key)) : reachable;
  const partChoices = listedChoices.filter((entry) => entry.key !== third).map((entry) => ({ key: entry.key as string, label: entry.label, on: !own.hidden.includes(entry.key) }));
  const serviceChoices = offeredServices.map((service) => ({ key: service.key, label: service.name, on: own.added.includes(service.key) }));
  const flip = (list: string[], key: string) => (list.includes(key) ? list.filter((entry) => entry !== key) : [...list, key]);
  const menu: MenuData | null =
    ready || props.signedIn
      ? {
          name: person?.name ?? "",
          products: products(person?.linked ?? []),
          section,
          accountSections: teamRoot ? [...props.accountSections, ["team", "Equipo"]] : props.accountSections,
          businesses: (businesses ?? []).map((entry) => ({ id: entry.site_id, name: entry.name ?? `Negocio ${entry.site_id}` })),
          siteId,
          onBusiness: props.setSiteId,
          parts: closed || !ready ? [] : ended ? reachable : items.parts,
          onPart: goTo,
          chosen: items.services,
          choices: closed || ended || !ready ? [] : partChoices.concat(serviceChoices, desk ? reachable.filter((entry) => LISTS.includes(entry.key)).map((entry) => ({ key: `pin:${entry.key}`, label: `Fijar lista de ${entry.label}`, on: isPinned(own, entry.key) })) : []),
          onToggle: (key) => {
            if (key.startsWith("pin:")) return prefer({ pins: { ...own.pins, [key.slice(4)]: !isPinned(own, key.slice(4)) } });
            if (!reachable.some((entry) => entry.key === key)) return prefer({ added: flip(own.added, key) });
            const back = own.hidden.includes(key);
            prefer({ hidden: flip(own.hidden, key), added: back ? [...own.added, key] : own.added.filter((entry) => entry !== key) });
          },
          onThird: !closed && third && reachable.length > 1 ? () => setChoosing(true) : null,
          onService: showService,
          onAccount: props.openAccount,
          onLogout: props.logout,
        }
      : null;

  const waits = projectRows.flatMap((start) => waitOf(start, start.project ? (projects.rows[start.project.id]?.project ?? null) : null) ?? []);
  const expiring = dueRows(dues.data);
  const general = ended ? attention(view, [], [], []) : attention(view, requestRows, projectRows, waits);
  const notices = general.concat(
    expiring.slice(0, 3).map(({ row, late }) => ({ key: `certificate-${row.id}`, title: row.recipient_name, detail: `${late ? "Venció" : "Vence"} ${shortDay(row.expires_at)} · ${row.achievement_name}`, late, target: { kind: "certificates" as const, id: row.id } })),
  );
  const due = providerDue(general);
  const tradeWaiting = expiring.length + (waitingPeople.data?.unattended ?? 0) + (sentQuotes.data?.counts.sent ?? 0) + (stocked.data?.low_count ?? 0) + (due.overdue + due.approve > 0 ? 1 : 0);
  const waiting = trade ? tradeWaiting : scope.cut ? general.length : (counting.data?.total ?? general.length + expiring.length);
  const overdue = general.some((notice) => notice.late) || (dues.data?.expired.length ?? 0) > 0;
  const checked = ended ? view !== null : view !== null && requests.data !== null && !requests.error && !starts.loading && !works.loading && !projects.loading && !worksFailed;
  const unchecked = checked ? null : shared ? "Ahora no podemos revisar tus pagos." : "Todavía no pudimos revisar todo.";
  const soughtText = withMerez ? asked : sought.site === siteId ? sought.text : "";
  const { keepTyped } = props;
  useEffect(() => keepTyped(soughtText), [keepTyped, soughtText]);
  const [mode, setMode] = useState<"ask" | "search">("ask");
  const [summon, setSummon] = useState(0);
  const [picked, setPicked] = useState(0);
  const sought_ = useSettled(soughtText.trim());
  const foundCustomers = useResource<CustomerPage>(access, root && holds("customers") && sought_ ? `${root}/customers?per_page=4&q=${encodeURIComponent(sought_)}` : null);
  const listedQuotes = useResource<QuotePage>(access, root && holds("quotes") && sought_ ? quotesPath(root, "", sought_, 4) : null);
  const customerRows: Found[] = (foundCustomers.data?.data ?? []).map((row) => ({ key: `customer-${row.id}`, title: customerName(row), where: "Clientes", target: { kind: "customers", id: row.id } }));
  const quoteRows: Found[] = (listedQuotes.data?.data ?? []).map((row) => ({ key: `quote-${row.id}`, title: `${quoteName(row)}${row.number ? ` · ${row.number}` : ""}`, where: "Cotizaciones", target: { kind: "quotes", id: row.id } }));
  const foundStock = useResource<StockPage>(access, root && holds("inventory") && sought_ ? `${root}/inventory?per_page=4&search=${encodeURIComponent(sought_)}` : null);
  const stockRows: Found[] = (foundStock.data?.data ?? []).map((row) => ({ key: `stock-${row.id}`, title: `${row.name} · ${levelView(row).text}`, where: "Inventario", target: { kind: "inventory", id: row.id } }));
  const matching = (rows: Found[]) => (soughtText.trim() ? rows : []);
  const certificateRows = matching(matchCertificates(certificates.data?.data ?? [], soughtText).map((row): Found => ({ key: `certificate-${row.id}`, title: row.recipient_name, where: "Certificados", target: { kind: "certificates", id: row.id } })));
  const companyRows = searchNames(companies.data?.data ?? [], soughtText).map((row): Found => ({ key: `company-${row.id}`, title: row.name, where: "Empresas", target: { kind: "companies", id: row.id } }));
  const oldRows = member ? [] : searchPanel(soughtText, { services: view?.services ?? [], pending: view?.pending ?? [], requests: requestRows, starts: projectRows });
  const sources: Partial<Record<Tab, Found[]>> = { customers: customerRows, quotes: quoteRows, certificates: certificateRows, companies: companyRows, inventory: stockRows };
  const found = mergeFound(
    sources[tab] ?? [],
    (["customers", "quotes", "certificates", "companies", "inventory"] as const).filter((key) => key !== tab).map((key) => sources[key] ?? []).concat([oldRows]),
  );
  const recording = !section && (tab === "customers" || tab === "quotes" || tab === "certificates" || tab === "companies");
  const creating = recording && holds(tab) ? (tab as "customers" | "quotes" | "certificates" | "companies") : null;
  const addCertificate = certificates.data?.can ? Boolean(certificates.data.can.create || certificates.data.can.upload) : undefined;
  const allowedNew = creating ? { customers: counted.data?.can?.create, quotes: quoted.data?.can?.create, certificates: addCertificate, companies: companies.data?.can?.create }[creating] : undefined;
  const barred = props.item === "new" && allowedNew === false ? creating : null;
  const setItem = props.setItem;
  useEffect(() => {
    if (!barred) return;
    const next = writePlace(window.location.search, { tab: barred, section: null, request: null, work: null, site: siteInAddress });
    window.history.replaceState(null, "", `${window.location.pathname}${next}`);
    setItem(null);
  }, [barred, siteInAddress, setItem]);
  const balance = !member && !ended ? balanceNotice(counting.data) : null;
  const noticed = balance !== null;
  const writingRecord = recording && (props.item === "new" || editing) && !barred;
  const filters: Partial<Record<Tab, string>> = { customers: "Buscar cliente", quotes: "Buscar cotización", certificates: "Buscar certificado", companies: "Buscar empresa", inventory: "Buscar producto" };
  const filtering = !section && props.item === null && holds(shownTab) ? (filters[shownTab] ?? "") : "";
  const listText = talk.mode === "talk" && talk.assistant !== null && mode !== "search" ? "" : soughtText;
  const pickTool = (tool: Tool) => {
    setSought({ site: siteId, text: "" });
    if (tool.kind === "search") {
      setMode("search");
      return setSummon((value) => value + 1);
    }
    setSummon(0);
    setPicked((value) => value + 1);
    goTo(tool.part);
    if (tool.part === "payments") setPayScope(tool.view || "due");
    else if (tool.part === "customers" || tool.part === "quotes" || tool.part === "certificates") setLens(tool.part, tool.view);
  };
  const mayAsk = canAsk && !member;
  const create = createOptions({
    ask: mayAsk,
    started: flow.started,
    quotes: Boolean(ready && !closed && !ended && holds("quotes") && canQuote),
    customers: Boolean(ready && !closed && !ended && holds("customers") && counted.data?.can?.create),
    certificates: Boolean(ready && !closed && !ended && holds("certificates") && addCertificate),
    companies: Boolean(ready && !closed && !ended && companies.data?.can?.create),
  });
  const working = Boolean(ready && !closed && !ended);
  const sections = working ? toolSections({ current: section ? "today" : shownTab, search: filtering, groups: homeGroups(reachable), credits: teamRoot !== null }) : [];
  const addable = working && (create.length > 0 || mayAsk);
  const onCreate = (key: (typeof create)[number]["key"]) => {
    setSought({ site: siteId, text: "" });
    setSummon(0);
    setPicked((value) => value + 1);
    if (key === "request") return newRequest();
    setSeed(null);
    setEdited(null);
    openRecord(({ quote: "quotes", customer: "customers", certificate: "certificates", company: "companies" } as const)[key], "new");
  };
  const onFile = mayAsk
    ? (picked: File) => {
        setAttached({ site: siteId, file: picked });
        if (!asking && !(tab === "chat" && !section && !withMerez)) newRequest();
      }
    : null;
  const plus = addable ? <Plus create={create} onCreate={onCreate} onFile={onFile} /> : null;
  const inner = working ? <Plus create={addable ? create : []} onCreate={onCreate} onFile={addable ? onFile : null} tools={sections} onTool={pickTool} /> : null;
  const tools = <Tools sections={sections} onPick={pickTool} />;
  const finder =
    ((canAsk && !member) || (ready && (custom || talk.assistant !== null))) && !asking && !target && (!threadPath || (withMerez && mode === "search")) && (!withMerez || mode === "search") && !writingRecord ? (
      <Composer
        key={`${shownTab}-${summon}-${picked}`}
        mode={mode}
        summoned={summon > 0}
        onMode={setMode}
        onClosed={withMerez ? () => setMode("ask") : undefined}
        plus={inner}
        provider={provider}
        talk={talk}
        filtering={filtering}
        onRecharge={recharge}
        noticed={noticed}
        onChat={(text) => {
          setChatWith("provider");
          props.setDraft([props.draft, text].filter(Boolean).join("\n"));
          goTo("chat");
        }}
        value={soughtText}
        found={found}
        canAsk={canAsk && !member}
        onChange={(text) => setSought({ site: siteId, text })}
        onOpen={openTarget}
        onAsk={(text) => {
          setSought({ site: siteId, text: "" });
          newRequest(text);
        }}
      />
    ) : undefined;

  const main = withMerez && !(mode === "search" && finder) ? talk.mode === "empty" ? <NoBalance talk={talk} noticed={noticed} onRecharge={recharge} /> : <MerezDock
        talk={talk}
        value={asked}
        found={found}
        plus={inner}
        onSearch={() => {
          setSought({ site: siteId, text: asked });
          setAsked("");
          setMode("search");
          setSummon((value) => value + 1);
        }}
        onOpen={(to) => {
          setAsked("");
          openTarget(to);
        }}
        onChange={setAsked}
      /> : (composer ?? finder);
  const listKey = !section && LISTS.includes(shownTab) ? shownTab : null;
  const pinned = listKey ? isPinned(own, listKey) : false;
  const talking = desk && split && talkOpen;
  const request = turn?.key === recordKey ? turn.value : null;
  const inputs = { width, pinned, hasRight: aside !== null || talking, talking, asked: request };
  const frame = desk && split && listKey ? { ...layout({ ...inputs, railOpen: own.rail }), talking } : null;
  const ask = (value: Asked) => setTurn({ key: recordKey, value });
  const peek = { on: peeked && Boolean(frame && !frame.list), show: showPeek, hide: hidePeek, close: closePeek };
  const toList = () => {
    ask("list");
    window.requestAnimationFrame(() => (document.querySelector<HTMLElement>(".cp .split-list [aria-current]") ?? document.querySelector<HTMLElement>(".cp .split-list .row-link"))?.focus());
  };
  const pick = (key: Tab) => (frame && !frame.list && key === shownTab && !section ? toList() : goTo(key));
  const extras = [
    ...railExtras(reachable, bar.map((entry) => entry.key), own.added).map((entry) => ({ key: entry.key as string, label: entry.label, icon: entry.icon, current: shownTab === entry.key && !section, run: () => pick(entry.key) })),
    ...items.services.map((service) => ({ key: service.key, label: service.name, icon: serviceLook(service).icon, current: false, run: () => showService(service.key) })),
  ];
  const grouped = homeGroups([
    ...items.parts,
    ...items.services.map((service) => ({ key: service.key, label: service.name, icon: serviceLook(service).icon, area: serviceLook(service).area })),
  ] as HomeEntry[]).map((group) => ({
    key: group.key,
    label: group.label,
    icon: GROUP_ICONS[group.key],
    items: group.items.map((item) => {
      const service = items.services.find((one) => one.key === String(item.key));
      return { key: String(item.key), label: item.label, icon: item.icon, current: !section && shownTab === item.key, run: () => (service ? showService(service.key) : pick(item.key as Tab)) };
    }),
  }));
  const railGroups = onlyService(grouped) ? grouped[0].items.map((item) => ({ key: item.key, label: item.label, icon: item.icon, items: [item] })) : grouped;
  const swappable = props.central === null && host.wordmark;
  const opened = outcome === null || outcome.kind === "ready";
  const theme = !swappable
    ? host
    : !outcome && !props.bootError && businesses === null
      ? waitingTheme(host)
      : opened && business
        ? businessTheme(host, business.brand, business.name, props.fonts)
        : host;
  const dock =
    main || plus ? (
      <div className="dock-row">
        {tools}
        <div className="dock-main">{main}</div>
        {plus}
      </div>
    ) : undefined;

  const verify = (
    <VerifyEmail
      client={access.client}
      email={person?.email ?? ""}
      onDone={() => {
        setConfirmed((value) => value + 1);
        props.retry();
      }}
    />
  );

  const awaiting = (kind: string) => general.filter((row) => row.target?.kind === kind).length;
  const tally: Partial<Record<PanelTab, number>> = {
    customers: counted.data?.unattended,
    quotes: quoted.data?.counts.draft,
    requests: awaiting("request"),
    payments: view?.pending.length,
    work: awaiting("work"),
    certificates: (dues.data?.expired.length ?? 0) + (dues.data?.expiring_soon.length ?? 0),
  };
  const lateParts: Partial<Record<PanelTab, boolean>> = { payments: view?.pending.some((row) => row.overdue === true && !row.review), certificates: (dues.data?.expired.length ?? 0) > 0 };
  const apps: HomeEntry[] = reachable.filter((entry) => (trade ? isTrade(entry.key) : true) && entry.key !== (member ? "chat" : third)).map((entry) => ({ ...entry, count: tally[entry.key], late: lateParts[entry.key] }));
  if (!trade && !member && teamRoot !== null && apps.some((entry) => entry.key === "payments")) apps.push({ key: "credits" as PanelTab, label: "Créditos", icon: "money" });
  const openApp = (key: PanelTab) => {
    const credits = (key as string) === "credits";
    if (credits || key === "payments") setPayScope(credits ? "credits" : "due");
    goTo(credits ? "payments" : key);
  };
  const [paired, setPaired] = useState<{ owner: string; pair: string[] } | null>(null);
  const appKeys = known ? homeGroups(apps).flatMap((group) => group.items.map((entry) => entry.key as string)) : [];
  const pairDue = appKeys.length > 6 && paired?.owner !== owner;
  const appList = appKeys.join();
  useEffect(() => {
    if (!pairDue) return;
    const pair = dailyRank(PREFS_STORE, person?.email ?? "", siteId, new Date().toLocaleDateString("sv"), appList.split(","));
    queueMicrotask(() => setPaired({ owner, pair }));
  }, [pairDue, appList, owner, person?.email, siteId]);
  const pair = paired?.owner === owner ? paired.pair : [];
  const todayBody =
    root && known ? (
      <Today
        access={access}
        base={root}
        overview={member ? null : view}
        requests={requestRows}
        starts={projectRows}
        projects={projects}
        provider={provider}
        heading={trade ? "" : "Hoy"}
        customers={!trade && holds("customers")}
        quotes={!trade && holds("quotes")}
        dues={trade ? null : dues.data}
        held={noticed}
        certificatesArea={areaOf(entries.find((entry) => entry.key === "certificates") ?? { key: "certificates" })}
        onCertificates={(value) => {
          goTo("certificates");
          setLens("certificates", value);
        }}
        onTarget={openTarget}
        onNew={() => newRequest()}
        onRecord={openRecord}
        onView={(to, value) => {
          goTo(to);
          setLens(to, value);
        }}
      />
    ) : null;

  const lead = leadPart(entries);
  const certificatesArea = areaOf(entries.find((entry) => entry.key === "certificates") ?? { key: "certificates" });
  const openList = (to: "customers" | "quotes" | "certificates" | "inventory") => goTo(to);
  const viewList = (to: "customers" | "quotes" | "certificates", value: string) => {
    goTo(to);
    setLens(to, value);
  };
  const leadData = { dues: dues.data, customers: waitingPeople, stock: stocked };
  const tradeBody =
    trade && root && known ? (
      shownTab === "today" ? (
        <TradeToday
          {...leadData}
          access={access}
          base={root}
          lead={lead}
          has={{ certificates: holds("certificates"), customers: holds("customers"), quotes: holds("quotes"), inventory: holds("inventory") }}
          area={certificatesArea}
          sent={sentQuotes}
          expiry={dues}
          provider={provider}
          due={due}
          onOpen={openRecord}
          onView={viewList}
          onList={openList}
          onService={() => goTo("service")}
        />
      ) : (
        <TradeHome
          {...leadData}
          access={access}
          base={root}
          certificates={certificates}
          apps={apps}
          pair={pair}
          lead={lead}
          area={certificatesArea}
          onApp={openApp}
          onNew={onCreate}
          may={{ certificate: Boolean(addCertificate), quote: canQuote, customer: Boolean(counted.data?.can?.create) }}
          onSearch={() => {
            setMode("search");
            setSummon((value) => value + 1);
          }}
          onOpen={openRecord}
          onView={viewList}
          onList={openList}
        />
      )
    ) : null;
  const backToService = trade && !member;

  let body;
  if (section && (props.signedIn || ready)) {
    body = (
      <>
        {section === "team" ? null : (
          <button type="button" className="back" onClick={goHome}>
            <Icon name="back" />
            Inicio
          </button>
        )}
        {props.signedIn && person?.unverified ? verify : null}
        <AccountArea key={confirmed} access={access} section={section} signedIn={props.signedIn} email={person?.email ?? ""} central={props.central} team={teamRoot} onBack={goHome} />
      </>
    );
  } else if (props.bootError) {
    body = (
      <>
        <Problem message={props.bootError} retry={props.retry} />
        <button type="button" className="link" onClick={props.logout}>
          Cerrar sesión
        </button>
      </>
    );
  } else if (!outcome) body = <Loading />;
  else if (outcome.kind === "link") body = <Consent access={access} pending={outcome.pending} resolve={props.resolve} logout={props.logout} />;
  else if (outcome.kind === "invitation") body = <InvitationCard key={outcome.ticket} provider={provider} client={access.client} invitation={outcome} email={person?.email ?? ""} resolve={props.resolve} logout={props.logout} />;
  else if (outcome.kind === "down") body = <Problem message={outcome.message} retry={props.retry} />;
  else if (outcome.kind === "verify") body = verify;
  else if (outcome.kind === "unavailable") {
    body = (
      <div className="list">
        {props.signedIn && person?.unverified ? verify : null}
        <section>
          <h2>Tus servicios no están disponibles en este momento</h2>
          <p className="mute">Tu cuenta funciona: el perfil y la seguridad están en el menú. Si necesitas algo de tus servicios, escríbenos.</p>
          <div className="links">
            <a className="soft" href="/contact/">
              Contactar
            </a>
            <button type="button" className="link" onClick={props.retry}>
              Intentar de nuevo
            </button>
          </div>
        </section>
      </div>
    );
  } else if (outcome.kind === "expired") {
    body = (
      <div className="list">
        <section>
          <h2>No pudimos entrar</h2>
          <p className="mute">{outcome.message}</p>
          <div className="links">
            <button type="button" className="soft" onClick={props.retry}>
              Intentar de nuevo
            </button>
            <button type="button" className="link" onClick={props.logout}>
              Cerrar sesión
            </button>
          </div>
        </section>
      </div>
    );
  } else if (outcome.kind === "guest") {
    body = (
      <Guest
        reason={outcome.reason}
        name={person?.name ?? ""}
        email={person?.email ?? ""}
        draft=""
        onLink={() => {
          access.client.askAgain();
          props.retry();
        }}
      />
    );
  } else if (base && siteId !== null && closed) {
    body = (
      <>
        <p className="band" role="status">
          <span>{shared}</span>
        </p>
        <button type="button" className="link" onClick={props.logout}>
          Cerrar sesión
        </button>
      </>
    );
  } else if (member && root && siteId !== null && scope.cut) {
    body = ownPanel ? (
      <div className="list">
        <section>
          <p className="mute" role="status">
            Tu panel está en el sitio de tu negocio.
          </p>
          <div className="links">
            <a className="act" href={ownPanel}>
              Abrir mi panel
            </a>
          </div>
        </section>
      </div>
    ) : (
      <p className="mute" role="status">
        Tu panel está en el sitio de tu negocio.
      </p>
    );
  } else if (tradeBody && daily) {
    body = (
      <div className="panel-view" id="view" key={root}>
        {base && props.returning && (props.returning.siteId === null || props.returning.siteId === siteId) ? <Confirming access={access} base={base} payKey={props.returning.key} onDone={refresh} /> : null}
        {tradeBody}
      </div>
    );
  } else if (member && root && siteId !== null && assisted && shownTab === "chat") {
    body = (
      <div className="panel-view" id="view" key={root}>
        <div className="list chat">
          <section>
            <h2 className="sr">Conversación</h2>
            {talk.said.length === 0 && !talk.busy ? <p className="mute">Pídele algo a {talk.assistant?.name} abajo, por texto o voz.</p> : <Conversation talk={talk} />}
          </section>
        </div>
      </div>
    );
  } else if (member && root && siteId !== null && first && daily) {
    body = (
      <div className="panel-view" id="view" key={root}>
        {shownTab === "today" ? (todayBody ?? <Loading />) : <HomeApps apps={apps} pair={pair} onApp={openApp} />}
      </div>
    );
  } else if (member && root && siteId !== null && (granted.error || !first || !LISTS.includes(shownTab))) {
    body = granted.error ? <Problem message={granted.error.message} retry={granted.reload} /> : known && !first ? <p className="mute">Todavía no tienes partes para ver en este panel. Pídeselas al dueño del negocio.</p> : <Loading />;
  } else if (root && siteId !== null && (shownTab === "certificates" || shownTab === "companies") && holds(shownTab)) {
    const shared_ = {
      access,
      base: root,
      item: props.item,
      onItem: (value: number | "new" | null) => {
        setEdited(null);
        props.setItem(value);
      },
      editing,
      onEditing: (value: boolean) => setEdited(value ? recordKey : null),
      text: listText,
      onClear: () => setSought({ site: siteId, text: "" }),
    };
    body = (
      <div className="panel-view" id="view" key={root}>
        {shownTab === "certificates" ? (
          <Certificates {...shared_} page={certificates} dues={dues.data} companies={companies.data?.data ?? []} view={lens.certificates} onView={(value) => setLens("certificates", value)} onChanged={certified} />
        ) : (
          <Companies {...shared_} page={companies} />
        )}
      </div>
    );
  } else if (root && siteId !== null && shownTab === "inventory" && holds(shownTab)) {
    body = (
      <div className="panel-view" id="view" key={root}>
        <Inventory access={access} base={root} owner={!member} item={props.item} onItem={props.setItem} text={listText} onClear={() => setSought({ site: siteId, text: "" })} />
      </div>
    );
  } else if (root && siteId !== null && (shownTab === "customers" || shownTab === "quotes") && holds(shownTab)) {
    body = (
      <div className="panel-view" id="view" key={root}>
        {shownTab === "customers" ? (
          <Customers
            onOpenQuote={holds("quotes") ? (id: number) => openRecord("quotes", id) : null}
            access={access}
            base={root}
            item={props.item}
            view={lens.customers}
            onView={(value) => setLens("customers", value)}
            onItem={(value) => {
              setEdited(null);
              props.setItem(value);
            }}
            editing={editing}
            onEditing={(value) => setEdited(value ? recordKey : null)}
            onQuote={holds("quotes") && canQuote ? quoteFor : null}
            text={listText}
            onClear={() => setSought({ site: siteId, text: "" })}
          />
        ) : (
          <Quotes
            onRecharge={teamRoot ? recharge : null}
            access={access}
            base={root}
            item={props.item}
            view={lens.quotes}
            onView={(value) => setLens("quotes", value)}
            onItem={(value) => {
              setSeed(null);
              setEdited(null);
              props.setItem(value);
            }}
            editing={editing}
            onEditing={(value) => setEdited(value ? recordKey : null)}
            seed={seed?.site === siteId ? seed.customer : null}
            pickCustomer={holds("customers")}
            text={listText}
            onClear={() => setSought({ site: siteId, text: "" })}
          />
        )}
      </div>
    );
  } else if (base && siteId !== null) {
    body = (
      <>
        <div className="panel-view" id="view" key={base}>
          {holds("service") && shownTab !== third && (shownTab === "requests" || shownTab === "chat") ? (
            <button type="button" className="back" onClick={backToService ? () => goTo("service") : goHome}>
              <Icon name="back" />
              {backToService ? "Mi servicio" : "Inicio"}
            </button>
          ) : null}
          {props.returning && (props.returning.siteId === null || props.returning.siteId === siteId) ? <Confirming access={access} base={base} payKey={props.returning.key} onDone={refresh} /> : null}
          {shared && shownTab === "home" ? <HomeApps apps={apps} pair={pair} onApp={openApp} /> : null}
          {shared && shownTab !== "chat" && shownTab !== "requests" ? null : shownTab === "chat" ? (
            <div className="list chat">
              {merezOn ? (
                <div className="chat-with" role="group" aria-label="Con quién hablas">
                  <button type="button" aria-pressed={chatWith === "merez"} onClick={() => setChatWith("merez")}>
                    {talk.assistant?.name}
                  </button>
                  <button type="button" aria-pressed={chatWith === "provider"} onClick={() => setChatWith("provider")}>
                    {capitalized(provider)}
                  </button>
                </div>
              ) : null}
              <section>
                <h2 className="sr">Conversación</h2>
                {withMerez ? (
                  talk.said.length === 0 && !talk.busy ? (
                    <p className="mute">Pídele algo a {talk.assistant?.name} abajo, por texto o voz.</p>
                  ) : (
                    <Conversation talk={talk} />
                  )
                ) : (
                  <Thread key={base} chat access={access} path={`${base}/messages`} provider={provider} version={props.chatVersion} onRead={unread.reload} />
                )}
              </section>
            </div>
          ) : shownTab === "requests" ? (
            <Requests
              ended={ended}
              closedToNew={Boolean(shared)}
              onMissing={() => redirect("home")}
              access={access}
              base={base}
              view={requestView}
              flow={flow}
              included={included}
              onChat={toChat}
              onKeep={(text) => setSought({ site: siteId, text })}
              requests={{ data: requests.data?.requests ?? null, error: requests.error?.message ?? "", reload: requests.reload }}
              provider={provider}
              version={props.chatVersion}
              onView={props.setRequestView}
              onChange={refresh}
            />
          ) : shownTab === "work" ? (
            <>
              <button type="button" className="back" onClick={backToService ? () => goTo("service") : goHome}>
                <Icon name="back" />
                {backToService ? "Mi servicio" : "Inicio"}
              </button>
              {starts.loading || works.loading || workLoading ? (
              <Loading />
            ) : projectRows.length === 0 ? (
              worksFailed ? (
                <Problem message="No pudimos cargar tu trabajo." retry={refresh} />
              ) : (
                <p className="mute">No tienes trabajos abiertos.</p>
              )
            ) : (
              <Work
                more={works.more}
                listFailed={works.failed}
                onListRetry={works.reload}
                onListen={listen}
                onSending={props.setSending}
                onSendError={props.setSendError}
                onSpare={(text) => props.setDraft([props.draft, text].filter(Boolean).join("\n"))}
                onClear={(stage) => props.setAim(`code-${stage.id}`, "")}
                access={access}
                base={base}
                starts={projectRows}
                projects={projects}
                provider={provider}
                signer={props.signer}
                open={props.openWork}
                onOpen={props.setOpenWork}
                target={target}
                onTarget={aim}
                changes={changes}
                onChangesClose={(sent) => {
                  setChanges(null);
                  if (sent) rewrite("");
                }}
                onDone={refresh}
                onProfile={() => props.openAccount("profile")}
                onPayments={() => props.setTab("payments")}
              />
            )}
            </>
          ) : !view ? (
            overview.error ? (
              <Problem message={overview.error.message} retry={overview.reload} />
            ) : (
              <Loading />
            )
          ) : shownTab === "payments" ? (
            <Payments access={access} base={base} siteId={siteId} overview={view} provider={provider} onChange={refresh} scope={payScope} onScope={setPayScope} credits={teamRoot !== null} onBack={holds("service") && shownTab !== third ? (backToService ? () => goTo("service") : goHome) : undefined} backLabel={backToService ? "Volver a Mi servicio" : undefined} />
          ) : requests.loading || starts.loading || works.loading || projects.loading ? (
            <Loading />
          ) : (
            <>
              {backToService && shownTab === "service" ? (
                <>
                  <h2 className="today">Mi servicio</h2>
                  <ServiceLinks
                    provider={provider}
                    credits={teamRoot !== null}
                    work={projectRows.length > 0}
                    onRequests={() => goTo("requests")}
                    onPayments={() => {
                      setPayScope("due");
                      goTo("payments");
                    }}
                    onChat={() => {
                      setChatWith("provider");
                      goTo("chat");
                    }}
                    onCredits={recharge}
                    onWork={() => {
                      props.setOpenWork(null);
                      props.setTab("work");
                    }}
                  />
                  {todayBody}
                  <Home
                    points={view?.extras?.loyalty !== false}
                    access={access}
                    base={base}
                    overview={view}
                    starts={projectRows}
                    projects={projects}
                    provider={provider}
                    apps={[]}
                    pair={pair}
                    onApp={openApp}
                    onPayments={() => goTo("payments")}
                    onWork={openWork}
                    onWorks={() => {
                      props.setOpenWork(null);
                      props.setTab("work");
                    }}
                  />
                </>
              ) : shownTab === "today" ? (
                todayBody
              ) : (
                <Home
                points={view?.extras?.loyalty !== false}
                  access={access}
                  base={base}
                  overview={view}
                  starts={projectRows}
                  projects={projects}
                  provider={provider}
                  apps={shownTab === "home" ? apps : []}
                  pair={pair}
                  onApp={openApp}
                  onPayments={() => goTo("payments")}
                  onWork={openWork}
                  onWorks={() => {
                    props.setOpenWork(null);
                    props.setTab("work");
                  }}
                />
              )}
              {requests.error ? <Problem message={requests.error.message} retry={requests.reload} /> : null}
              {worksFailed || Object.values(projects.rows).some((row) => row.failed) ? <Problem message="No pudimos actualizar tu trabajo." retry={refresh} /> : null}
            </>
          )}
        </div>
      </>
    );
  } else {
    body = <Problem message="Tu cuenta no tiene un negocio conectado." retry={props.retry} />;
  }

  const banded = !section && !closed && root !== null;
  const inBase = banded && base !== null && !(member && root) && !LISTS.includes(shownTab) && shownTab !== "inventory";
  const strip: Notice[] = banded
    ? [
        ...(inBase && ended ? [{ key: "ended", title: endedText(provider, business?.link?.ended_at ?? null) }] : []),
        ...(inBase && shared && shownTab !== "chat" && shownTab !== "requests" ? [{ key: "shared", title: shared, actions: [{ label: "Ir al chat", run: () => props.setTab("chat") }] }] : []),
        ...(balance ? [{ key: "balance", title: balance.title, body: balance.body, failed: balance.state === "recharge_failed", actions: [{ label: "Recargar", run: recharge }] }] : []),
        ...(inBase && props.welcome && !ended
          ? [{ key: "welcome", title: "¡Bienvenido!", body: "Si quieres entrar con contraseña, créala en Seguridad.", actions: [{ label: "Crear contraseña", run: () => props.openAccount("security") }, { label: "Ahora no", run: props.closeWelcome }] }]
          : []),
      ]
    : [];

  const place = listKey ? (reachable.find((entry) => entry.key === listKey)?.label ?? "") : "";
  const framed = {
    desk,
    wide: width >= 1024,
    list: frame ? frame.list : true,
    right: frame ? frame.right : ("off" as const),
    talking,
    aside,
    place,
    pin: desk && listKey ? { on: pinned, toggle: () => prefer({ pins: { ...own.pins, [listKey]: !pinned } }) } : null,
    setSplit,
    setAside,
    setTalking,
    peek,
    bringList: toList,
    openRight: () => ask("right"),
    closeRight: () => ask("closed"),
  };

  return (
    <FrameContext.Provider value={framed}>
    <Shell
      frame={frame}
      theme={theme}
      menu={menu}
      place={theme === host && (businesses?.length ?? 0) > 1 ? (business?.name ?? `Negocio ${siteId}`) : ""}
      nav={{
        entries: bar,
        current: section ? null : ended ? (activeKey(entries, shownTab) as Tab) : bar.some((entry) => entry.key === shownTab) ? shownTab : null,
        onPick: pick,
        rail: { open: own.rail, listed: frame ? frame.list : null, onSave: (open) => prefer({ rail: open }), extras: ended || closed ? [] : extras },
        groups: ended || closed || !ready ? [] : railGroups,
        peek: frame && !frame.list ? peek : undefined,
        counts: ended ? undefined : { today: { value: waiting, label: "pendientes", late: overdue }, chat: { value: unread.data?.total ?? 0, label: "sin leer", late: false } },
        third:
          third && reachable.length > 1
            ? {
                key: third,
                onHold: () => {
                  prefer({ tip: true });
                  setChoosing(true);
                },
                tip: known && !section && shownTab === "home" && !own.tip,
                onSeen: () => prefer({ tip: true }),
              }
            : undefined,
      }}
      bell={ready && !closed && !member ? <Bell items={notices} unchecked={unchecked} onOpen={openTarget} /> : undefined}
      dock={dock}
    >
      <Notices items={strip} />
      {ownPanel && ready && !member && !section && shownTab === "home" ? (
        <div className="links">
          <a className="soft" href={ownPanel}>
            Abrir mi panel
          </a>
        </div>
      ) : null}
      {body}
      {talk.viewing && root ? <DocumentView key={talk.viewing.document.key} viewing={talk.viewing} access={access} base={member ? root : (live ?? root)} onClose={talk.close} /> : null}
      {choosing && third ? (
        <Modal title="Tercer acceso" anchored onClose={() => setChoosing(false)}>
          <ul className="choose third">
            {reachable.map((entry) => (
              <li key={entry.key}>
                <button
                  type="button"
                  data-third={entry.key}
                  aria-pressed={entry.key === third}
                  onClick={() => {
                    prefer({ third: entry.key, tip: true });
                    setChoosing(false);
                  }}
                >
                  <Icon name={entry.icon} />
                  <span>{entry.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}
    </Shell>
    </FrameContext.Provider>
  );
}
