import type { MascotWear } from "./mascot";

export type PlanTerm = string;

export type ComposerTerm = {
  key: PlanTerm;
  label: string;
  phrase?: string;
  factor?: number;
  suffix?: string;
  note?: string;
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
};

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
  included?: Record<string, string>;
  includedIn?: string[];
  billing?: "recurring" | "once";
  suffix?: string;
  note?: string;
  hidden?: boolean;
  link?: { href: string; label: string; detail: string };
};

export type ComposerCopy = {
  title: string;
  start: string;
  variant: string;
  extras: string;
  unavailable: string;
  invoice: string;
  once: string;
  review: string;
};

export type ComposerCatalog = {
  plans: ComposerPlan[];
  extras: ComposerExtra[];
  defaultPlan: string;
  terms?: ComposerTerm[];
  variants?: { key: string; label: string }[];
  copy?: Partial<ComposerCopy>;
  describeTotals?: boolean;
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

export type ComposerInvitation = { wide: string; narrow?: string };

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

export type ComposerChat = {
  key: string;
  api: string;
  greeting: string;
  policyVersion: string;
  clientHref?: string;
  turnstileKey?: string;
  fields?(): Record<string, unknown>;
  adopt?(): string | null;
  forgotten?(): void;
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
    checkout?(plan: string, term: PlanTerm): string;
    agent(text: string): string;
  };
  loadCatalog(): Promise<ComposerCatalog | null>;
  requestQuote(request: QuoteRequest): Promise<boolean>;
  navigate(href: string, replace?: boolean): void;
};
