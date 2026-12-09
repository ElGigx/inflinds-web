import DsShell, { type ShellSection } from "@/components/ds/DsShell";
import { PAGES, SECTIONS, pageHref } from "@/lib/ds/model";

export default function DesignSystemLayout({ children }: { children: React.ReactNode }) {
  const sections: ShellSection[] = SECTIONS.map((section) => ({
    key: section.key,
    label: section.label,
    href: section.href,
    pages: PAGES.filter((page) => page.section === section.key).map((page) => ({ title: page.title, href: pageHref(page) })),
  }));
  return <DsShell sections={sections}>{children}</DsShell>;
}
