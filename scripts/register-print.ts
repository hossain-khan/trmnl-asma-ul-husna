/**
 * Print the exact URLs to paste into https://trmnl.com/plugins/my/new
 *
 * Usage:
 *   npm run register:print
 *   npm run register:print -- https://your-worker.your-subdomain.workers.dev
 */
export {};

const baseArg = process.argv[2] || "https://asma-ul-husna.trmnl.us";
const base = baseArg.replace(/\/+$/, "");

console.log(`
TRMNL Third Party Plugin Registration URLs
Form: https://trmnl.com/plugins/my/new (requires Developer Edition)
====================================================================

Installation URL:                 ${base}/install
Installation Success Webhook URL: ${base}/webhook/installed
Plugin Management URL:            ${base}/manage
Plugin Markup URL:                ${base}/markup
Uninstallation Webhook URL:       ${base}/webhook/uninstalled
Knowledge Base URL:               ${base}/docs

Reminders:
- Description must be <= 35 characters.
- Icon: upload assets/icon.png (512x512 recommended).
- Categories: pick up to 3 from https://trmnl.com/api/categories.
- Plugin Management URL must NOT include a query string of its own.
- After saving, copy the Client ID from https://trmnl.com/plugins/my
  and set the Worker runtime secrets:
    npx wrangler secret put TRMNL_CLIENT_ID
    openssl rand -hex 32 | npx wrangler secret put SESSION_SECRET
`);
