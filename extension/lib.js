// Shared by the background worker, the popup, the settings page and the tests.
// Nothing here touches the network: the extension only ever reads the address of the tab you're on.

// The live address. On a custom domain, site/tools/set-url.mjs rewrites this, the study list entry above
// and the bridge match in manifest.json in the zip it ships. Change them here too before a Chrome Web Store submission.
export const APP_URL = "https://outstudyteam-hash.github.io/outstudy-site/app.html";

export const DEFAULTS = {
  // Sites that stop the clock. A rule is a domain ("reddit.com", which also covers old.reddit.com)
  // or a domain with a path ("youtube.com/shorts"). The longest matching rule wins, so
  // "youtube.com/shorts" can be distracting while a YouTube lecture is not.
  distract: ["tiktok.com", "instagram.com", "facebook.com", "x.com", "twitter.com", "reddit.com", "snapchat.com",
    "pinterest.com", "tumblr.com", "9gag.com", "netflix.com", "disneyplus.com", "primevideo.com", "twitch.tv",
    "youtube.com/shorts", "youtube.com/feed/trending"],
  // Sites you study on. They always count, and in "Only my study sites" mode they are the only thing that counts.
  study: ["outstudyteam-hash.github.io/outstudy-site", "scholar.google.com", "docs.google.com", "drive.google.com",
    "classroom.google.com", "overleaf.com", "notion.so", "wikipedia.org", "jstor.org", "sciencedirect.com", "link.springer.com",
    "pubmed.ncbi.nlm.nih.gov", "khanacademy.org", "quizlet.com", "coursera.org", "office.com", "sharepoint.com"],
  counts: "all",   // "all": everything except distracting sites counts | "study": only study sites count
  alerts: true,    // notify after 30 s on a distracting site during a session
  block: false,    // send distracting sites to a "Not now" page during a session
  idleMin: 10      // minutes with no keyboard or mouse before the clock stops
};

export const CATS = {
  study: "Study sites",
  other: "Other sites",
  away: "Other apps",
  distract: "Distracting sites",
  idle: "Away from keyboard",
  paused: "Paused"
};

export const normRule = s => {
  let r = String(s || "").trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[a-z0-9._~%!$&'()*+,;=:@\/-]*)?$/.test(r) || r.length > 120) return "";
  return r;
};

export const hostOf = url => {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, "").toLowerCase() : ""; } catch (e) { return ""; }
};

// How specific a rule's match is: 0 = no match, otherwise the rule's length (longer = more specific)
export const matchLen = (rule, url) => {
  let u; try { u = new URL(url); } catch (e) { return 0; }
  if (!/^https?:$/.test(u.protocol)) return 0;
  const i = rule.indexOf("/"), rh = i < 0 ? rule : rule.slice(0, i), rp = i < 0 ? "" : rule.slice(i);
  const h = u.hostname.replace(/^www\./, "").toLowerCase();
  if (h !== rh && !h.endsWith("." + rh)) return 0;
  if (rp) { const p = u.pathname.toLowerCase(); if (p !== rp && !p.startsWith(rp.endsWith("/") ? rp : rp + "/")) return 0; }
  return rule.length;
};

// study | distract | other. Browser pages (new tab, settings, PDFs opened from disk) are "other".
export const classify = (url, cfg, allow = []) => {
  if (!hostOf(url)) return "other";
  const best = list => (list || []).reduce((m, r) => Math.max(m, matchLen(r, url)), 0);
  const a = best(allow), s = best(cfg.study), d = best(cfg.distract);
  if (a) return "study";
  if (d > s) return "distract";
  if (s) return "study";
  return "other";
};

export const counts = (cat, cfg) => cat === "study" || (cfg.counts !== "study" && (cat === "other" || cat === "away"));

export const fixCfg = c => {
  c = c && typeof c === "object" ? c : {};
  const list = (v, d) => Array.isArray(v) ? [...new Set(v.map(normRule).filter(Boolean))].slice(0, 300) : d.slice();
  const idle = Math.round(+c.idleMin);
  return {
    distract: list(c.distract, DEFAULTS.distract),
    study: list(c.study, DEFAULTS.study),
    counts: c.counts === "study" ? "study" : "all",
    alerts: c.alerts === undefined ? DEFAULTS.alerts : !!c.alerts,
    block: !!c.block,
    idleMin: [5, 10, 15, 20, 30].includes(idle) ? idle : DEFAULTS.idleMin
  };
};

export const fmt = ms => { const m = Math.floor(ms / 60000); return m >= 60 ? Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m" : m + "m"; };
export const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return (s >= 3600 ? Math.floor(s / 3600) + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0") : String(Math.floor(s / 60)).padStart(2, "0")) + ":" + String(s % 60).padStart(2, "0"); };
export const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, n);
