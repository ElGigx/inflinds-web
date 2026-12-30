import type { MascotWear } from "./mascot";

export type PlanTerm = string;

export type ComposerTerm = {
  key: PlanTerm;
  label: string;
  months?: number;
  phrase?: string;
  factor?: number;
  suffix?: string;
  note?: string;
  total?: string;
};

export type ComposerPlan = {
  key: string;
  name: string;
  title?: string;
  detail?: string;
  variant?: string;
  custom?: boolean;
  terms?: PlanTerm[];
  starting?: Record<string, number>;
  free: boolean;
  perMonth: Record<PlanTerm, number>;
  totals: Record<PlanTerm, number>;
  savings: string | null;
  note: string | null;
  included?: number;
  includedLabel?: string;
  partial?: Record<string, string>;
  space?: { total: number; amounts: Record<PlanTerm, number | null> }[];
};

export type ComposerStageModule = {
  key: string;
  name: string;
  line: string;
  does: string[];
  plans: string[];
  from: string;
  note: string;
};

export type ComposerStage = { key: string; label: string; hint: string; modules: ComposerStageModule[]; soon: string[] };

export type ComposerScale = {
  unit: string;
  steps: { value: number; price: number }[];
  multiplierMax: number;
};

export type ComposerExtra = {
  id: string;
  label: string;
  price: number | null;
  stepper?: boolean;
  scale?: ComposerScale;
  tiers?: { from: number; price: number | null }[];
  included?: Record<string, string>;
  includedIn?: string[];
  billing?: "recurring" | "once" | "yearly";
  suffix?: string;
  note?: string;
  hidden?: boolean;
  group?: string;
  exclusive?: string;
  quote?: string;
  link?: { href: string; label: string; detail: string };
};

export type ComposerCopy = {
  title: string;
  start: string;
  variant: string;
  extras: string;
  unavailable: string;
  once: string;
  review: string;
};

export type ComposerGroup = { key: string; label: string; hint?: string; plans?: boolean };

export type ComposerProposal = {
  name: string;
  title: string;
  empty: string;
  once: string;
  yearly?: string;
  quoted: string;
  request: string;
  action: string;
  short: string;
  note: string;
  sent: string;
};

export type ComposerCatalog = {
  plans: ComposerPlan[];
  extras: ComposerExtra[];
  defaultPlan: string;
  terms?: ComposerTerm[];
  variants?: { key: string; label: string }[];
  copy?: Partial<ComposerCopy>;
  describeTotals?: boolean;
  stages?: ComposerStage[];
  groups?: ComposerGroup[];
  proposal?: ComposerProposal;
};

export type EntryKind = "answer" | "page" | "module" | "article" | "tool" | "case";

export type IndexEntry = {
  id: string;
  kind: EntryKind;
  title: string;
  summary: string;
  url: string;
  answer?: string;
  source?: string;
  keys?: string;
  related?: string[];
  live?: "plans";
};

export type AccessIcon = "tag" | "box" | "sliders" | "truck" | "user" | "calculator" | "book";

export type ComposerAccess = {
  id: string;
  label: string;
  icon: AccessIcon;
  href?: string;
  view?: "prices" | "builder";
  phoneOnly?: boolean;
};

export type ComposerInvitation = { wide: string; narrow?: string; suggestions?: string[] };

export type ShellOptions = {
  mascotWear?: MascotWear;
  invitation?: ComposerInvitation;
  pillOn?: "desktop";
  agentName: string;
  agentHint?: string;
  agentLine?: string;
  placeholder: string;
  accountHref: string;
  privacyHref: string;
  consentText: string;
  accesses: ComposerAccess[];
  suggestions: string[];
};

export type ConsentAdapter = {
  status(): "pending" | "unset" | "accepted" | "rejected";
  reopened(): boolean;
  set(choice: "accepted" | "rejected"): void;
  close(): void;
  subscribe(listener: () => void): () => void;
};

export type QuoteRequest = {
  name: string;
  email: string;
  message: string;
  marketing: boolean;
};

export type BusinessFamily = { key: string; name: string; examples: string };

export type BusinessType = { key: string; name: string; family: string; words: string[] };

export type BusinessDirectory = { families: BusinessFamily[]; types: BusinessType[]; generic?: string[] };

export type ComposerOffer = { label: string } & ({ action: "find" } | { action: "build" } | { action: "send" } | { action: "contact" } | { action: "reply"; reply: string });

export type ComposerBrand = { logo: string; label: string; href: string; mark?: string };

export type ChatPerson = { name: string; email?: string; phone?: string; company?: string };

export type ComposerFactPrompt = { key: string; label: string; ask: string };

export type ComposerChat = {
  brand?: ComposerBrand;
  facts?: ComposerFactPrompt[];
  keepsFacts?: boolean;
  builds?: boolean;
  guide?(text: string): string | null;
  planPrompts?: string[];
  offers?: ComposerOffer[];
  directory?(): Promise<BusinessDirectory>;
  typeField?: string;
  key: string;
  api: string;
  greeting: string;
  planNotes?: Record<string, string>;
  policyVersion: string;
  clientHref?: string;
  turnstileKey?: string;
  fields?(): Record<string, unknown>;
  adopt?(): string | null;
  forgotten?(): void;
  identified?(person: ChatPerson | null): void;
};

export type ComposerConfig = ShellOptions & {
  chat?: ComposerChat;
  ownFieldSelector?: string;
  track?(event: "open" | "write"): void;
  indexUrl: string;
  consent: ConsentAdapter;
  totalLine: string;
  links: {
    pricing: string;
    contact: string;
    signup?: string;
    checkout?(plan: string, term: PlanTerm, space?: number): string;
    agent(text: string): string;
  };
  loadCatalog(): Promise<ComposerCatalog | null>;
  requestQuote(request: QuoteRequest): Promise<boolean>;
  navigate(href: string, replace?: boolean): void;
};
