import { pathToFileURL } from "node:url";

const NAMES = ["NEXT_PUBLIC_MEREZ_API_URL", "NEXT_PUBLIC_MEREZ_ACCOUNT_HOME"];

function isLocal(value) {
  let host;
  try {
    host = new URL(value.includes("://") ? value : `http://${value}`).hostname;
  } catch {
    return false;
  }
  return host === "localhost" || host.endsWith(".localhost") || host.startsWith("127.") || host === "0.0.0.0" || host === "[::1]";
}

export function localUrls(env) {
  return NAMES.filter((name) => env[name] && isLocal(env[name]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: nextEnv } = await import("@next/env");
  nextEnv.loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });
  const found = localUrls(process.env);
  if (found.length > 0) {
    console.error(`Production build stopped: ${found.join(", ")} points to this computer.`);
    process.exit(1);
  }
}
