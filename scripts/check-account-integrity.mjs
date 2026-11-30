const DEFAULT_URL = "https://cdn.merez.co/merez-account-1.13.0.js";
const url = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_URL || DEFAULT_URL;
const integrity = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_INTEGRITY || "";

let host = "";
try {
  host = new URL(url).hostname;
} catch {
  console.error(`NEXT_PUBLIC_MEREZ_ACCOUNT_URL no es una URL valida: ${url}`);
  process.exit(1);
}

const local = host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");

if (!local && !/^sha384-[A-Za-z0-9+/]{64}$/.test(integrity)) {
  console.error(
    `El script de la cuenta (${url}) sale de un CDN y necesita su hash SRI: define NEXT_PUBLIC_MEREZ_ACCOUNT_INTEGRITY con el accountIntegrity (sha384-...) del manifest.json de esa version.`,
  );
  process.exit(1);
}
