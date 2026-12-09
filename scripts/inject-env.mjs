// Puts the Google tag ID into the built site.
//
// Run by `npm run build` after it copies the site into dist/. It reads
// google_analytics_id (a GTM-… container ID, or a G-… GA4 ID) from the
// environment first, so Netlify's own environment variable wins there,
// and otherwise from .env (which is never committed). It then replaces
// the placeholder in dist/js/analytics.js. A missing or invalid ID fails
// the build so an untagged site cannot be published by accident.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const NAMES = [
  "google_analytics",
  "GOOGLE_ANALYTICS",
  "google_analytics_id",
  "GOOGLE_ANALYTICS_ID",
  "GTM_ID",
];
const PLACEHOLDER = "__GTM_ID__";
const FILE = "dist/js/analytics.js";

function fromDotEnv() {
  if (!existsSync(".env")) return "";
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([\w.-]+)\s*=\s*(.*?)\s*$/);
    if (m && NAMES.includes(m[1])) return m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return "";
}

const id = (
  NAMES.map((n) => process.env[n]).find(Boolean) || fromDotEnv()
).trim();

if (!/^(GTM|G)-[A-Z0-9]+$/.test(id)) {
  console.error(
    "analytics: set google_analytics_id to a valid GTM- or G- ID in the environment or .env before building. No analytics ID was injected.",
  );
  process.exit(1);
}

const src = readFileSync(FILE, "utf8");
if (!src.includes(PLACEHOLDER)) {
  console.error(`analytics: ${PLACEHOLDER} not found in ${FILE}`);
  process.exit(1);
}
writeFileSync(FILE, src.split(PLACEHOLDER).join(id));
console.log(`analytics: ${id} -> ${FILE}`);
