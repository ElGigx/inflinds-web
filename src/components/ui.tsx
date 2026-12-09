import Link from "next/link";
import type { ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-5 ${className}`}>{children}</div>;
}

export type Tone = "light" | "dark";

export function Eyebrow({ children, tone = "light" }: { children: ReactNode; tone?: Tone }) {
  if (tone === "dark") {
    return (
      <span className="inline-block font-display font-extrabold text-xs uppercase tracking-[0.18em] text-human">
        {children}
      </span>
    );
  }
  return (
    <span className="inline-block rounded-md border border-human-line bg-human px-2.5 py-1 font-display font-extrabold text-xs uppercase tracking-[0.18em] text-action">
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  center = false,
  tone = "light",
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  center?: boolean;
  tone?: Tone;
}) {
  return (
    <div className={`${center ? "mx-auto text-center" : ""} max-w-2xl`}>
      {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
      <h2
        className={`mt-3 font-display font-extrabold text-3xl sm:text-4xl leading-tight tracking-tight ${
          tone === "dark" ? "text-white" : "text-ink"
        }`}
      >
        {title}
      </h2>
      {intro && (
        <p className={`mt-4 text-lg leading-relaxed ${tone === "dark" ? "text-fog-300" : "text-slate"}`}>
          {intro}
        </p>
      )}
    </div>
  );
}

type BtnProps = { href: string; children: ReactNode; className?: string };

export function PrimaryButton({
  href,
  children,
  className = "",
  size = "md",
  onClick,
}: BtnProps & { size?: "md" | "sm"; onClick?: () => void }) {
  const sizing = size === "sm" ? "min-h-11 px-4 py-2 text-sm" : "min-h-12 px-6 py-3";
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-2xl bg-gradient-cta ${sizing} font-bold text-white transition-[filter,transform] duration-100 hover:brightness-110 active:scale-[0.98] ${className}`}
    >
      {children}
    </Link>
  );
}

export function SecondaryButton({ href, children, className = "", tone = "light" }: BtnProps & { tone?: Tone }) {
  if (tone === "dark") {
    return (
      <Link
        href={href}
        className={`inline-flex items-center justify-center rounded-2xl min-h-12 border-2 border-white/40 px-6 py-3 font-bold text-white transition-colors duration-100 hover:border-white hover:bg-white/10 ${className}`}
      >
        {children}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-2xl min-h-12 border-2 border-action bg-white px-6 py-3 font-bold text-action transition-colors duration-100 hover:bg-action hover:text-on-action ${className}`}
    >
      {children}
    </Link>
  );
}

const accentMap = {
  brand: "bg-brand-50 text-brand-600",
  magenta: "bg-magenta-50 text-magenta-text",
  orange: "bg-orange-50 text-orange-text",
} as const;

export function AccentTag({ accent, children }: { accent: keyof typeof accentMap; children: ReactNode }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${accentMap[accent]}`}>
      {children}
    </span>
  );
}
