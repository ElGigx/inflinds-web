const DOMAINS = [
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
  "live.com",
  "hotmail.es",
  "outlook.es",
  "yahoo.es",
  "yahoo.com.co",
  "une.net.co",
];

function distance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

export function suggestEmail(value: string): string | null {
  const text = value.trim().toLowerCase();
  const at = text.lastIndexOf("@");
  if (at < 1) return null;
  const domain = text.slice(at + 1);
  if (!domain || DOMAINS.includes(domain)) return null;
  const close = DOMAINS.map((known) => [distance(domain, known), known] as const)
    .filter(([steps, known]) => steps <= (known.length > 8 ? 2 : 1))
    .sort((a, b) => a[0] - b[0])[0];
  return close ? `${text.slice(0, at)}@${close[1]}` : null;
}

export function contactProblem(value: string): string | null {
  const text = value.trim();
  if (!text) return "Escribe tu WhatsApp o tu correo.";
  if (text.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text) ? null : "Revisa el correo: falta algo.";
  }
  const digits = text.replace(/\D/g, "").length;
  return /^\+?[\d\s().-]+$/.test(text) && digits >= 7 && digits <= 15 ? null : "Revisa el número o escribe un correo.";
}
