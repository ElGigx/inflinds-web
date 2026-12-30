"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { MEREZ_API, PORTAL_PARTNER } from "@/lib/merez";
import { accountSection, captured, classifyAccount, withoutEntryParams, type AccountSection } from "@/lib/client/entry";
import type { PanelTheme } from "@/lib/client/brand";
import { INFLINDS_THEME } from "@/lib/client/brand-inflinds";
import { changesProblem, CHANGES_MAX, waitOf } from "@/lib/client/projects";
import { fileLink } from "@/lib/client/request-types";
import { joinWorks } from "@/lib/client/works";
import { keepPlace, readPlace, resumePlace, writePlace, type Place } from "@/lib/client/place";
import { attention, navEntries, partnerText, searchPanel, type AttentionTarget, type Found, type PanelTab } from "@/lib/client/panel";
import { chooseSite, endedText, linkEnded, products, readIncluded, returnedPayment, troubled, type Link, type LinkedService, type Overview, type ProjectStart, type RequestRow } from "@/lib/client/rules";
import { ApiError, createClient, type Client, type Outcome, type PendingLink } from "@/lib/client/session";
import AccountArea from "./AccountArea";
import Bell from "./Bell";
import Composer from "./Composer";
import Home from "./Home";
import InvitationCard from "./Invitation";
import { Guest } from "./Outside";
import { useRequestTalk } from "./NewRequest";
import { errorText, Icon, Loading, Problem, useResource, type PanelAccess } from "./parts";
import Payments from "./Payments";
import Requests, { type RequestView } from "./Requests";
import Shell, { type MenuData } from "./Shell";
import Thread from "./Thread";
import { useAssistant } from "./useAssistant";
import VerifyEmail from "./VerifyEmail";
import Work, { useProjectList, useProjects, type WriteTarget } from "./Work";
import "./panel.css";

type Tab = PanelTab;

const PAY_POLL_MS = 4000;
const PAY_POLL_TRIES = 15;
const PLACE_KEY = "inflinds.client.place";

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

export default function ClientPanel({ theme = INFLINDS_THEME, address = false, accountHome = "" }: { theme?: PanelTheme; address?: boolean; accountHome?: string }) {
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
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [chatVersion, setChatVersion] = useState(0);
  const [focusTarget, setFocusTarget] = useState("");
  const [target, setTarget] = useState<WriteTarget | null>(null);
  const [aims, setAims] = useState<Record<string, string>>({});
  const [openWork, setOpenWork] = useState<number | null>(null);
  const [placed, setPlaced] = useState(false);
  const wantedSite = useRef<number | null>(null);
  const holder = useRef<string | null>(null);
  const who = useRef<string | null>(null);

  const goPlace = useCallback((place: Place) => {
    setSection(place.section);
    setTab(place.tab);
    setRequestView(place.request === "new" ? { kind: "new" } : place.request ? { kind: "open", id: place.request } : { kind: "list" });
    setOpenWork(place.work);
  }, []);

  const leave = useCallback((url: string) => {
    const saved = keepPlace(window.location.search, who.current);
    if (saved) window.sessionStorage.setItem(PLACE_KEY, saved);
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
      if (result.kind === "signin") return leave(address && entered.current ? "/login/?closed=1" : "/login/");
      if (address && result.kind === "down" && result.status === 0 && entered.current) return leave("/login/?closed=1");
      if (result.kind === "ready") {
        try {
          const me = await client.portal<{ user: { name: string; email: string }; partner?: { name?: unknown }; businesses: Business[] }>("/me");
          if (!alive) return;
          const paying = client.returningPayment();
          if (who.current !== null && who.current !== me.user.email) {
            setDraft("");
            setAims({});
            setTarget(null);
            setOpenWork(null);
            setRequestView({ kind: "list" });
          }
          who.current = me.user.email;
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
      site: many ? siteId : null,
    });
    if (next !== window.location.search) {
      const url = `${window.location.pathname}${next}`;
      const created = readPlace(window.location.search).request === "new" && requestView.kind === "open";
      if (!placed || created) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
    }
    if (!placed) queueMicrotask(() => setPlaced(true));
  }, [client, settled, placed, tab, section, requestView, openWork, many, siteId]);

  useEffect(() => {
    const back = () => {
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
      <Shell theme={theme} menu={null}>
        <Loading />
      </Shell>
    );
  }

  const access: PanelAccess = { client, authLost };

  async function logout() {
    window.sessionStorage.removeItem(PLACE_KEY);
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
  theme: PanelTheme;
  central: string | null;
  access: PanelAccess;
  signer: string;
  target: WriteTarget | null;
  setTarget: (target: WriteTarget | null) => void;
  aims: Record<string, string>;
  setAim: (key: string, value: string) => void;
  openWork: number | null;
  setOpenWork: (id: number | null) => void;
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
  const { access, outcome, person, businesses, siteId, tab, section, requestView, theme } = props;
  const provider = theme.provider;
  const [confirmed, setConfirmed] = useState(0);
  const currentSite = useRef(siteId);
  useEffect(() => {
    currentSite.current = siteId;
  }, [siteId]);
  const ready = outcome?.kind === "ready" && businesses !== null && siteId !== null;
  const base = ready ? `/businesses/${siteId}` : null;
  const business = businesses?.find((entry) => entry.site_id === siteId);
  const overview = useResource<{ overview: Overview }>(access, base);
  const requests = useResource<{ requests: RequestRow[] }>(access, base ? `${base}/requests` : null);
  const ended = linkEnded(business?.link);
  const shared = overview.error?.data.error === "shared_record" ? partnerText(overview.error.message, provider) : "";
  const live = ended || shared ? null : base;
  const starts = useResource<{ data: ProjectStart[] }>(access, live ? `${live}/project-starts` : null);

  const offered = useResource<unknown>(access, live && tab === "requests" && !section ? `${live}/request-types` : null);
  const included = readIncluded(offered.data);
  const works = useProjectList(access, live);
  const projectRows = joinWorks(starts.data?.data ?? [], works.rows);
  const firstRunning = projectRows.find((work) => work.summary && ["active", "paused"].includes(work.summary.status));
  const projectIds = projectRows.flatMap((work) => (work.project && (!work.summary || work.summary.waiting_for_you || work === firstRunning || work.id === props.openWork || projectRows.length === 1) ? [work.project.id] : []));
  const projects = useProjects(access, live, projectIds);
  const openRow = projectRows.length === 1 ? projectRows[0] : projectRows.find((work) => work.id === props.openWork);
  const workLoading = works.rows === null && !openRow ? projects.loading : Boolean(openRow?.project && !projects.rows[openRow.project.id]);
  const [sought, setSought] = useState<{ site: number | null; text: string }>({ site: siteId, text: "" });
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
  const refresh = useCallback(() => {
    reloadOverview();
    reloadRequests();
    reloadStarts();
    reloadWorks();
    reloadProjects();
  }, [reloadOverview, reloadRequests, reloadStarts, reloadWorks, reloadProjects]);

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
    if (!focusTarget || tab !== "home" || section || !view) return;
    const node = document.getElementById(focusTarget);
    if (!node) return;
    node.scrollIntoView({ block: "center" });
    node.focus({ preventScroll: true });
    setFocusTarget("");
  }, [focusTarget, tab, section, view, setFocusTarget]);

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

  const lostSection = ready && ended && !section && tab !== "payments" && tab !== "requests";
  const lostWork = ready && !section && tab === "work" && !ended && (Boolean(shared) || (!starts.loading && !works.loading && !worksFailed && projectRows.length === 0));
  const lostAccount = ready && section !== null && section !== "security" && !props.signedIn;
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

  async function send(path: string, text: string, body: Record<string, string> = { body: text }) {
    if (writing.current) return;
    writing.current = true;
    const from = currentSite.current;
    props.setSending(true);
    props.setSendError("");
    try {
      await access.client.portal(path, "POST", body);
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
    if (!text || props.sending) return;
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

  const shownTab: Tab = ended && tab !== "payments" && tab !== "requests" ? "payments" : tab;
  const closed = Boolean(shared) && props.central !== null;
  const composing = ready && !section && !ended && !closed && (asking || target !== null || threadPath !== null);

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
    props.setTab(key);
    if (key === "requests") props.setRequestView({ kind: "list" });
    if (key === "work" && !target) props.setOpenWork(null);
    if (key !== "chat") refresh();
  };

  const showService = (key: string) => {
    props.setTab("home");
    props.setFocusTarget(`service-${key}`);
  };

  const openTarget = (to: AttentionTarget | Found["target"]) => {
    setSought({ site: siteId, text: "" });
    if (to.kind === "request") return openRequest(to.id);
    if (to.kind === "work") return openWork(to.id);
    if (to.kind === "service") return showService(to.key);
    goTo("payments");
  };

  const canAsk = ready && !ended && !shared;
  const menu: MenuData | null =
    ready || props.signedIn
      ? {
          name: person?.name ?? "",
          products: products(person?.linked ?? []),
          services: ended ? [] : (view?.services ?? []),
          section,
          accountSections: props.accountSections,
          businesses: (businesses ?? []).map((entry) => ({ id: entry.site_id, name: entry.name ?? `Negocio ${entry.site_id}` })),
          siteId,
          onBusiness: props.setSiteId,
          onAsk: canAsk ? () => newRequest() : null,
          onPayments: ready && !closed ? () => goTo("payments") : null,
          onWork: ready && !ended && !shared && projectRows.length > 0 ? () => goTo("work") : null,
          onService: showService,
          onAccount: props.openAccount,
          onLogout: props.logout,
        }
      : null;

  const waits = projectRows.flatMap((start) => waitOf(start, start.project ? (projects.rows[start.project.id]?.project ?? null) : null) ?? []);
  const notices = ended ? attention(view, [], [], []) : attention(view, requestRows, projectRows, waits);
  const entries = navEntries({ ready, ended, closed });
  const checked = ended ? view !== null : view !== null && requests.data !== null && !requests.error && !starts.loading && !works.loading && !projects.loading && !worksFailed;
  const unchecked = checked ? null : shared ? "Ahora no podemos revisar tus pagos." : "Todavía no pudimos revisar todo.";
  const talk = useAssistant(access, live, view?.assistant, refresh);
  const soughtText = sought.site === siteId ? sought.text : "";
  const finder =
    canAsk && !section && !asking && !target && !threadPath ? (
      <Composer
        key={shownTab}
        provider={provider}
        talk={talk}
        onChat={(text) => {
          setSought({ site: siteId, text: "" });
          props.setDraft([props.draft, text].filter(Boolean).join("\n"));
          goTo("chat");
        }}
        value={soughtText}
        found={searchPanel(soughtText, { services: view?.services ?? [], pending: view?.pending ?? [], requests: requestRows, starts: projectRows })}
        askLabel={flow.started ? "Seguir" : "Solicitud"}
        onChange={(text) => setSought({ site: siteId, text })}
        onOpen={openTarget}
        onAsk={(text) => {
          setSought({ site: siteId, text: "" });
          newRequest(text);
        }}
      />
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

  let body;
  if (section && (props.signedIn || ready)) {
    body = (
      <>
        <button type="button" className="back" onClick={goHome}>
          <Icon name="back" />
          Inicio
        </button>
        {props.signedIn && person?.unverified ? verify : null}
        <AccountArea key={confirmed} access={access} section={section} signedIn={props.signedIn} email={person?.email ?? ""} central={props.central} />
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
  } else if (base && siteId !== null) {
    body = (
      <>
        <div className="panel-view" id="view" key={base}>
          {ended ? (
            <p className="band">
              <span>{endedText(provider, business?.link?.ended_at ?? null)}</span>
            </p>
          ) : null}
          {shared && shownTab !== "chat" && shownTab !== "requests" ? (
            <div className="band" role="status">
              <span>{shared}</span>
              <button type="button" className="link" onClick={() => props.setTab("chat")}>
                Ir al chat
              </button>
            </div>
          ) : null}
          {props.welcome && !ended ? (
            <div className="band">
              <span>¡Bienvenido! Si quieres entrar con contraseña, créala en Seguridad.</span>
              <button type="button" className="link" onClick={() => props.openAccount("security")}>
                Crear contraseña
              </button>
              <button type="button" className="link" onClick={props.closeWelcome}>
                Ahora no
              </button>
            </div>
          ) : null}
          {props.returning && (props.returning.siteId === null || props.returning.siteId === siteId) ? <Confirming access={access} base={base} payKey={props.returning.key} onDone={refresh} /> : null}
          {shared && shownTab !== "chat" && shownTab !== "requests" ? null : shownTab === "chat" ? (
            <div className="list chat">
              <section>
                <h2 className="sr">Conversación</h2>
                <Thread key={base} chat access={access} path={`${base}/messages`} provider={provider} version={props.chatVersion} />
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
              <button type="button" className="back" onClick={goHome}>
                <Icon name="back" />
                Inicio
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
            <Payments access={access} base={base} siteId={siteId} overview={view} provider={provider} onChange={refresh} />
          ) : requests.loading || starts.loading || works.loading || projects.loading ? (
            <Loading />
          ) : (
            <>
              <Home
                access={access}
                base={base}
                overview={view}
                requests={requestRows}
                starts={projectRows}
                projects={projects}
                provider={provider}
                onPayments={() => props.setTab("payments")}
                onRequest={openRequest}
                onNew={() => newRequest()}
                onWork={openWork}
                onWorks={() => {
                  props.setOpenWork(null);
                  props.setTab("work");
                }}
              />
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

  return (
    <Shell
      theme={theme}
      menu={menu}
      place={(businesses?.length ?? 0) > 1 ? (business?.name ?? `Negocio ${siteId}`) : ""}
      nav={{ entries, current: section ? null : shownTab, onPick: goTo }}
      bell={ready && !closed ? <Bell items={notices} unchecked={unchecked} onOpen={openTarget} /> : undefined}
      dock={composer ?? finder}
    >
      {body}
    </Shell>
  );
}
