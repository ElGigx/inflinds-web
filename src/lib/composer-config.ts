import type { ComposerConfig, ComposerInvitation, ShellOptions } from "@/composer/types";
import { allProducts, offerProducts } from "@/lib/catalog";
import { DRAFT_NAME } from "@/lib/composer-draft";
import {
  closePreferences,
  getConsentStatus,
  isPreferencesOpen,
  setConsent,
  subscribeConsent,
} from "@/lib/consent";
import { attributionFields, sendLead } from "@/lib/lead";
import { MEREZ_API, MEREZ_INGEST_KEY, TURNSTILE_SITE_KEY } from "@/lib/merez";
import { buildOffer, type ProductLink } from "@/lib/offer";
import { POLICY_VERSION } from "@/lib/policy";
import { PRODUCT_GUIDE, productGuide } from "@/lib/product-guide";
import { DELIVERY_DAYS, promises } from "@/lib/promises";
import { PRODUCTS } from "@/lib/routes";
import { buildServices } from "@/lib/services-offer";

const AGENT_HREF = "#colibri:";

export const COMPOSER_CHAT = process.env.NEXT_PUBLIC_COMPOSER_CHAT === "on" && !!MEREZ_INGEST_KEY;

export const SHELL_OPTIONS: ShellOptions = {
  agentName: "Colibrí",
  pillOn: "desktop",
  placeholder: "Busca o pregunta",
  agentHint: COMPOSER_CHAT ? "Conversa aquí, con IA" : "Abre el chat o te lleva a Contacto",
  agentLine: COMPOSER_CHAT ? "Colibrí · al enviar conversas aquí" : "Colibrí · al enviar pasas al chat o a Contacto",
  accountHref: "/login/",
  privacyHref: "/privacy/",
  consentText: "Cookies de medición y publicidad, solo si aceptas.",
  accesses: [
    { id: "products", label: "Productos", icon: "box", href: "/products/" },
    { id: "tools", label: "Herramientas", icon: "calculator", href: "/tools/" },
    { id: "build", label: "Armar", icon: "sliders", view: "builder" },
    { id: "resources", label: "Recursos", icon: "book", href: "/blog/" },
    { id: "account", label: "Cuenta", icon: "user", href: "/login/", phoneOnly: true },
  ],
  suggestions: ["Precios", "Servicios", "Tengo una tienda"],
};

export function composerInvitation(pathname: string | null | undefined): ComposerInvitation {
  const path = (pathname ?? "/").replace(/\/+$/, "") || "/";
  if (path === "/") return { wide: "Cuéntame tu proyecto" };
  if (path === "/pricing") return { wide: "¿Qué plan me sirve?" };
  if (path.startsWith("/services")) return { wide: "¿Qué necesitas resolver?" };
  return { wide: SHELL_OPTIONS.placeholder };
}

type PublicPlan = { key: string; name: string; price_cop: number | null };

async function merezLinks(): Promise<ProductLink[]> {
  try {
    const response = await fetch(`${MEREZ_API.replace(/\/$/, "")}/public/plans`, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return [];
    const plans = (await response.json()) as PublicPlan[];
    return plans
      .filter((plan) => Number(plan.price_cop) > 0)
      .map((plan) => ({
        id: `product:merez:${plan.key}`,
        label: `Merez ${plan.name}`,
        href: "https://www.merez.co/pricing/",
        action: "Ver en merez.co",
        detail: `$\u00a0${Math.trunc(Number(plan.price_cop)).toLocaleString("es-CO")} al mes en merez.co. Si tu nivel ya lo trae, no lo pagas otra vez.`,
      }));
  } catch {
    return [];
  }
}

function productLinks(): ProductLink[] {
  return PRODUCTS.filter((product) => product.key === "learn" || (COMPOSER_CHAT && product.key === "llevalo")).map((product) => ({
    id: `product:${product.key}`,
    label: product.label,
    href: product.href,
    action: "Conocerlo",
    detail: COMPOSER_CHAT && product.key === "learn" ? `${product.tagline} Por ahora, con invitación.` : product.tagline,
  }));
}

function merezLink(): ProductLink[] {
  return PRODUCTS.filter((product) => product.key === "merez").map((product) => ({ id: "product:merez", label: product.label, href: product.href, action: "Conocerlo", detail: product.tagline }));
}

function focusChat(): void {
  const panel = document.querySelector<HTMLElement>(".mzc-panel");
  if (!panel) return;
  let tries = 20;
  const seek = () => {
    if (panel.hidden || panel.contains(document.activeElement)) return;
    const found = ["textarea", ".mzc-door", "button"]
      .flatMap((selector) => Array.from(panel.querySelectorAll<HTMLElement>(selector)))
      .find((element) => element.checkVisibility());
    found?.focus();
    if (!panel.contains(document.activeElement) && tries-- > 0) window.setTimeout(seek, 100);
  };
  window.setTimeout(seek, 60);
  const closed = new MutationObserver(() => {
    if (!panel.hidden) return;
    closed.disconnect();
    if (document.activeElement && document.activeElement !== document.body && !panel.contains(document.activeElement)) return;
    const back = Array.from(document.querySelectorAll<HTMLElement>(".mzb-pill, .mzb-door")).find((element) => element.checkVisibility());
    back?.focus({ preventScroll: true });
  });
  closed.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
}

function openChat(): boolean {
  const bubble = document.querySelector<HTMLButtonElement>(".mzc-bubble");
  if (!bubble) return false;
  if (bubble.getAttribute("aria-expanded") !== "true") bubble.click();
  focusChat();
  return true;
}

function keepDraft(text: string): void {
  try {
    window.sessionStorage.setItem(DRAFT_NAME, text);
  } catch {
    return;
  }
}

export function composerConfig(push: (href: string, replace?: boolean) => void, onChat: () => void): ComposerConfig {
  return {
    ...SHELL_OPTIONS,
    indexUrl: "/composer-index.json",
    chat: COMPOSER_CHAT
      ? {
          key: MEREZ_INGEST_KEY,
          api: MEREZ_API,
          greeting: "Hola, soy Colibrí, de Inflinds. Cuéntame qué necesitas: tu sitio web, vender en línea o ayuda con tu servicio.",
          policyVersion: POLICY_VERSION,
          clientHref: "/account/",
          brand: { logo: '<img src="/brand/logo-blanco.svg" alt="" width="128" height="32">', mark: '<img src="/icon.svg" alt="Inflinds" width="15" height="24">', label: "Inflinds, ir al inicio", href: "/" },
          builds: true,
          keepsFacts: true,
          guide: productGuide,
          facts: [
            { key: "sells", label: "Qué vendes", ask: "Cuéntame qué vendes y a quién." },
            { key: "goal", label: "Qué buscas", ask: "¿Qué quieres lograr primero: que te escriban, vender en línea o verte mejor?" },
            { key: "site", label: "Tu sitio hoy", ask: "¿Ya tienes sitio? Si lo tienes, escríbeme la dirección." },
            { key: "date", label: "Para cuándo", ask: "¿Para cuándo lo necesitas?" },
          ],
          offers: [
            { action: "build", label: "Armar mi solución" },
            {
              action: "reply",
              label: "¿Cuánto se demora?",
              reply: `- Página de aterrizaje: ${DELIVERY_DAYS.landing} días hábiles\n- Sitio informativo: ${DELIVERY_DAYS["sitio-informativo"]} días hábiles\n- Tienda en línea: ${DELIVERY_DAYS.ecommerce} días hábiles\n${promises.start} ${promises.rounds}`,
            },
            { action: "reply", label: "Busco Merez, Llévalo o Learn", reply: PRODUCT_GUIDE },
            { action: "contact", label: "Hablar con una persona" },
          ],
          turnstileKey: TURNSTILE_SITE_KEY || undefined,
          fields: attributionFields,
        }
      : undefined,
    ownFieldSelector: "#content form textarea",
    totalLine: "El precio publicado es el total que pagas.",
    consent: {
      status: getConsentStatus,
      reopened: isPreferencesOpen,
      set: setConsent,
      close: closePreferences,
      subscribe: subscribeConsent,
    },
    links: {
      pricing: "/pricing/",
      contact: "/contact/",
      agent: (text) => `${AGENT_HREF}${encodeURIComponent(text)}`,
    },
    loadCatalog: async () => {
      const [products, merez, all] = await Promise.all([offerProducts(), merezLinks(), COMPOSER_CHAT ? allProducts() : []]);
      if (COMPOSER_CHAT) return buildServices(products, all, [...(merez.length ? merez : merezLink()), ...productLinks()]);
      return buildOffer(products, [...merez, ...productLinks()]);
    },
    requestQuote: async (request) => {
      const response = await sendLead({
        type: "contact",
        name: request.name,
        email: request.email,
        message: request.message,
        consent_granted: true,
        marketing_consent: request.marketing,
        consent_policy_version: POLICY_VERSION,
      });
      return response.ok;
    },
    navigate: (href, replace) => {
      if (href.startsWith(AGENT_HREF)) {
        const text = decodeURIComponent(href.slice(AGENT_HREF.length));
        if (text) {
          keepDraft(text);
          push("/contact/", replace);
        } else if (openChat()) onChat();
        else push("/contact/", replace);
      } else if (/^https?:/.test(href)) window.location.assign(href);
      else push(href, replace);
    },
  };
}
