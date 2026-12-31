export const LARGE_FILE = 8 * 1024 * 1024;

const KINDS: Record<string, string> = { quote: "Cotización", certificate: "Certificado" };

const day = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function documentMeta({ kind, status, date }: { kind: string; status?: string; date?: string }): string {
  const when = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? day.format(new Date(`${date}T00:00:00Z`)) : "";
  return [KINDS[kind] ?? "", status ?? "", when].filter(Boolean).join(" · ");
}

export function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
