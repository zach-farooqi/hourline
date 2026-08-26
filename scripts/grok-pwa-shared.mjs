export const DEFAULT_APP_NAME = "Hourline";
export const OG_SERVICE_URL_DEFAULT = "";
export const OG_SITE_REL_PATH = "src/lib/og/site.json";
export const GROK_EXTENSIONS_SCRIPT_SRC = "";
export function escapeHtml(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
export function appNameFromHost() { return DEFAULT_APP_NAME; }
export function publicAppHost(h) { return h ?? ""; }
export function resolvePublicHost(h) { return h ?? ""; }
export function isInstallQuery() { return false; }
export function isDocumentPath(p) { return !String(p ?? "").includes("."); }
export function acceptsHtml(a) { return String(a ?? "").includes("text/html"); }
export function stripInstallParams(u) { return u ?? "/"; }
export function renderInstallPageHtml() { return "<!doctype html><title>Hourline</title>"; }
export function renderWebManifest() {
  return JSON.stringify({ name: "Hourline", short_name: "Hourline", display: "standalone", start_url: "/" });
}
export function grokPwaHeadTags() { return []; }
export function readGrokProjectId() { return ""; }
export function readXCreator() { return ""; }
export function readXCreatorId() { return ""; }
export function grokXCreatorHeadTags() { return []; }
export function grokExtensionsHeadTags() { return []; }
export function readOgSite() { return {}; }
export function snapshotOgIdentity() { return { site: { title: "Hourline", card: "custom", color: "0c0d0b" } }; }
export function injectGrokPwaHead(html) { return html; }
export function createHeadInjector() {
  return { push() { return []; }, flush() { return []; } };
}
