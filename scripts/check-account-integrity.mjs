import { readFileSync } from "node:fs";

const pinned = JSON.parse(readFileSync(new URL("../src/lib/account-script.json", import.meta.url), "utf8"));
const url = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_URL || pinned.url;
const integrity = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_INTEGRITY || (process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_URL ? "" : pinned.integrity);

let host = "";
try {
  host = new URL(url, "http://localhost").hostname;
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
