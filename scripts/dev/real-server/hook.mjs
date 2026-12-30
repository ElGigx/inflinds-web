import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

const [reference, status = "APPROVED", cents = "2000000", id = `local-${Date.now()}`] = process.argv.slice(2);
if (!reference || !process.env.REAL_SERVER_WORK) {
  console.error("usage: node hook.mjs <reference> [APPROVED|DECLINED] [amount_in_cents] [id], with env.sh sourced");
  process.exit(1);
}
const tx = { id, status, amount_in_cents: Number(cents), reference, currency: "COP" };
mkdirSync(`${process.env.REAL_SERVER_WORK}/tx`, { recursive: true });
writeFileSync(`${process.env.REAL_SERVER_WORK}/tx/${id}.json`, JSON.stringify(tx));
const timestamp = Math.floor(Date.now() / 1000);
const properties = ["transaction.id", "transaction.status", "transaction.amount_in_cents"];
const checksum = createHash("sha256").update(`${tx.id}${tx.status}${tx.amount_in_cents}${timestamp}evt_test_local`).digest("hex");
const res = await fetch(`http://127.0.0.1:${process.env.API_PORT ?? 8123}/api/v1/webhooks/wompi`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "transaction.updated", data: { transaction: tx }, timestamp, signature: { properties, checksum } }) });
console.log(res.status, (await res.text()).slice(0, 200));
