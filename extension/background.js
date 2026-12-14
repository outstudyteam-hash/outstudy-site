// Outstudy extension: the session clock.
// A session is a target of focused minutes. Time counts while you're on study sites, other sites or other apps
// (unless you chose "Only my study sites"); it stops on distracting sites, while paused and when you're away from
// the keyboard. Reach the target and the session scores its minutes; end it early and it scores zero.
// Timing is worked out from timestamps at every event, so it stays right when Chrome puts this worker to sleep.
import { DEFAULTS, CATS, classify, counts, fixCfg, hostOf, normRule, clean, fmt, APP_URL } from "./lib.js";

const TICK = "tick", ALERT = "alert";
const MAX_GAP = 120000;        // a gap longer than this between events means the computer slept: it counts as away
const ALERT_AFTER = 30000;     // ms on a distracting site before the alert
const COLORS = { run: "#FF3B30", distract: "#F5C451", off: "#6B6B76" };

let chain = Promise.resolve();
const serial = fn => (chain = chain.then(fn).catch(e => console.error("[outstudy]", e)));
const now = () => Date.now();
const rid = () => now().toString(36) + Math.random().toString(36).slice(2, 7);

async function load() {
  const o = await chrome.storage.local.get(["cfg", "sess", "log", "last"]);
  return { cfg: fixCfg(o.cfg), sess: o.sess || null, log: Array.isArray(o.log) ? o.log : [], last: o.last || null };
}

// Where is the student right now?
async function context(cfg, sess) {
  if (sess.status === "pause") return { cat: "paused", host: "" };
  let st = "active";
  try { st = await chrome.idle.queryState(cfg.idleMin * 60); } catch (e) {}
  if (st !== "active") return { cat: "idle", host: "" };
  let win = null;
  try { win = await chrome.windows.getLastFocused({ populate: true, windowTypes: ["normal", "popup", "app"] }); } catch (e) {}
  if (!win || !win.focused) return { cat: "away", host: "" };
  const tab = (win.tabs || []).find(t => t.active);
  const url = tab ? (tab.url || tab.pendingUrl || "") : "";
  if (url.startsWith(chrome.runtime.getURL(""))) return { cat: url.includes("blocked.html") ? "distract" : "other", host: "", tabId: tab.id };
  return { cat: classify(url, cfg, sess.allow), host: hostOf(url), tabId: tab && tab.id, url };
}

// Add the time since the last event to whatever the student was doing then
function accrue(sess, cfg, t) {
  const d = Math.max(0, t - sess.last), live = Math.min(d, MAX_GAP);
  sess.acc[sess.cat] = (sess.acc[sess.cat] || 0) + live;
  sess.acc.idle = (sess.acc.idle || 0) + (d - live);
  if (counts(sess.cat, cfg)) sess.focus += live;
  if (sess.host && live && (sess.cat === "study" || sess.cat === "other" || sess.cat === "distract")) {
    const k = sess.host + "|" + sess.cat; sess.hosts[k] = (sess.hosts[k] || 0) + live;
  }
  sess.last = t;
}

// A snapshot for the popup and the web app, projected to this moment without saving
export function peek(sess, cfg, t = now()) {
  if (!sess) return null;
  const c = counts(sess.cat, cfg), live = Math.min(Math.max(0, t - sess.last), MAX_GAP);
  const acc = Object.assign({}, sess.acc); acc[sess.cat] = (acc[sess.cat] || 0) + live;
  return { id: sess.id, start: sess.start, len: sess.len, subj: sess.subj, status: sess.status, cat: sess.cat, host: sess.host,
    counting: sess.status === "run" && c, focus: Math.min(sess.len * 60000, sess.focus + (c ? live : 0)), acc, at: t, expires: sess.expires, from: sess.from,
    allow: sess.allow.slice() };
}

async function badge(sess, cfg) {
  if (!sess) {
    await chrome.action.setBadgeText({ text: "" });
    await chrome.action.setTitle({ title: "Outstudy: not locked in" });
    await chrome.action.setIcon({ path: { 16: "icons/idle16.png", 32: "icons/idle32.png" } }).catch(() => {});
    return;
  }
  const p = peek(sess, cfg), left = Math.max(0, Math.ceil((sess.len * 60000 - p.focus) / 60000));
  const color = sess.status !== "run" || sess.cat === "idle" ? COLORS.off : sess.cat === "distract" || !p.counting ? COLORS.distract : COLORS.run;
  await chrome.action.setBadgeText({ text: sess.status === "pause" ? "II" : String(left) });
  await chrome.action.setBadgeBackgroundColor({ color });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: color === COLORS.distract ? "#0A0A0D" : "#FFFFFF" });
  const state = sess.status === "pause" ? "paused" : p.counting ? "counting" : "not counting (" + CATS[sess.cat].toLowerCase() + ")";
  await chrome.action.setTitle({ title: "Outstudy: " + fmt(p.focus) + " of " + sess.len + " focused minutes, " + state });
  await chrome.action.setIcon({ path: { 16: "icons/icon16.png", 32: "icons/icon32.png" } }).catch(() => {});
}

const notify = (id, title, message) => chrome.notifications.create(id + "-" + rid(), { type: "basic", iconUrl: "icons/icon128.png", title, message, priority: 0 }).catch(() => {});

async function finish(st, ok, why, end) {
  const { sess, cfg } = st;
  const mins = k => Math.round((sess.acc[k] || 0) / 60000);
  const rec = { id: sess.id, t: sess.start, e: Math.round(end), m: sess.len, s: sess.subj, ok, why: ok ? "" : why,
    focus: Math.min(sess.len, Math.round(sess.focus / 60000)), study: mins("study"), other: mins("other") + mins("away"), distract: mins("distract"),
    idle: mins("idle"), paused: mins("paused"), src: "ext", from: sess.from, synced: false };
  const log = [rec].concat(st.log.filter(r => r.id !== rec.id)).slice(0, 200);
  const hosts = Object.entries(sess.hosts).map(([k, v]) => { const [h, c] = k.split("|"); return { h, c, m: Math.round(v / 60000) }; })
    .filter(x => x.m > 0).sort((a, b) => b.m - a.m).slice(0, 8);
  await chrome.storage.local.set({ sess: null, log, last: { rec, hosts, at: now() } });
  await chrome.alarms.clear(TICK); await chrome.alarms.clear(ALERT);
  await badge(null, cfg);
  notify("done", ok ? "+" + sess.len + " points. Locked in." : "Session scored zero",
    ok ? sess.len + " focused minutes" + (sess.subj ? " on " + sess.subj : "") + ". Open Outstudy Web to bank your points." : why);
}

// The heart of it: account for the time since the last event, then look at where the student is now
async function update() {
  const st = await load(), { sess, cfg } = st;
  if (!sess) return badge(null, cfg);
  const t = now();
  accrue(sess, cfg, t);
  const target = sess.len * 60000;
  if (sess.focus >= target) return finish(st, true, "", t - (sess.focus - target));
  if (t > sess.expires) {
    const h = Math.round((sess.expires - sess.start) / 360000) / 10;
    return finish(st, false, "Didn't reach " + sess.len + " focused minutes within " + h + " hours.", t);
  }
  const ctx = await context(cfg, sess);
  if (ctx.cat === "distract" && sess.cat !== "distract") {
    sess.distractAt = t; sess.alerted = false;
    if (cfg.alerts) chrome.alarms.create(ALERT, { when: t + ALERT_AFTER });
  }
  sess.cat = ctx.cat; sess.host = ctx.host;
  await chrome.storage.local.set({ sess });
  await badge(sess, cfg);
  if (ctx.cat === "distract" && cfg.block && sess.status === "run" && ctx.tabId != null && ctx.url) blockTab(ctx.tabId, ctx.url);
  const al = await chrome.alarms.get(TICK); if (!al) chrome.alarms.create(TICK, { periodInMinutes: 0.5 });
}

function blockTab(tabId, url) {
  chrome.tabs.update(tabId, { url: chrome.runtime.getURL("blocked.html") + "?u=" + encodeURIComponent(url) }).catch(() => {});
}

async function startSession(msg) {
  const st = await load();
  if (st.sess) return { error: "You're already locked in." };
  const len = Math.round(+msg.len);
  if (!(len >= 1 && len <= 180)) return { error: "Pick 1 to 180 minutes." };
  const t = now();
  const sess = { id: "x" + rid(), start: t, len, subj: clean(msg.subj, 40), status: "run", cat: "other", host: "", focus: 0, last: t,
    acc: { study: 0, other: 0, away: 0, distract: 0, idle: 0, paused: 0 }, hosts: {}, allow: [], pauses: 0,
    expires: t + Math.max(2 * 3600000, 3 * len * 60000), from: msg.from === "web" ? "web" : "ext", distractAt: 0, alerted: false };
  await chrome.storage.local.set({ sess });
  chrome.alarms.create(TICK, { periodInMinutes: 0.5 });
  await update();
  return { ok: true };
}

async function setStatus(status) {
  const st = await load(), { sess, cfg } = st;
  if (!sess || sess.status === status) return { ok: !!sess };
  accrue(sess, cfg, now());
  sess.status = status; if (status === "pause") sess.pauses++;
  await chrome.storage.local.set({ sess });
  await update();
  return { ok: true };
}

async function handle(msg, sender) {
  const st = await load();
  switch (msg && msg.cmd) {
    case "state": {
      // Only the extension's own pages see site names; the web app gets totals only
      const own = sender && sender.url && sender.url.startsWith(chrome.runtime.getURL(""));
      const pending = st.log.filter(r => !r.synced).slice(0, 50);
      const out = { sess: peek(st.sess, st.cfg), cfg: own ? st.cfg : { counts: st.cfg.counts, block: st.cfg.block }, pending, version: chrome.runtime.getManifest().version };
      if (own) { out.last = st.last; out.log = st.log.slice(0, 20); }
      if (!own && out.sess) { out.sess.host = ""; out.sess.allow = []; }
      return out;
    }
    case "start": return startSession(msg);
    case "pause": return setStatus("pause");
    case "resume": return setStatus("run");
    case "end": {
      if (!st.sess) return { ok: false };
      accrue(st.sess, st.cfg, now());
      await finish(st, false, "You quit early.", now());
      return { ok: true };
    }
    case "ack": {
      const ids = new Set((Array.isArray(msg.ids) ? msg.ids : []).map(String));
      const log = st.log.map(r => ids.has(r.id) ? Object.assign(r, { synced: true }) : r);
      await chrome.storage.local.set({ log });
      return { ok: true };
    }
    case "allow": { // "I need this for study": allowed for the rest of this session only
      if (!st.sess) return { ok: false };
      const r = hostOf(msg.url); if (!r) return { ok: false };
      st.sess.allow = [...new Set(st.sess.allow.concat(r))];
      await chrome.storage.local.set({ sess: st.sess });
      return { ok: true };
    }
    case "mark": { // move a site to the study or distracting list for good
      const r = normRule(msg.rule || hostOf(msg.url)); if (!r || !["study", "distract"].includes(msg.as)) return { ok: false };
      const other = msg.as === "study" ? "distract" : "study";
      st.cfg[msg.as] = [...new Set(st.cfg[msg.as].concat(r))];
      st.cfg[other] = st.cfg[other].filter(x => x !== r);
      await chrome.storage.local.set({ cfg: st.cfg });
      await update();
      return { ok: true, rule: r };
    }
    case "cfg": {
      const cfg = fixCfg(Object.assign({}, st.cfg, msg.cfg));
      await chrome.storage.local.set({ cfg });
      chrome.idle.setDetectionInterval(cfg.idleMin * 60);
      await update();
      return { ok: true, cfg };
    }
    case "defaults": return { cfg: fixCfg(DEFAULTS) };
    case "clear": { await chrome.storage.local.set({ log: st.log.filter(r => !r.synced), last: null }); return { ok: true }; }
  }
  return { error: "Unknown command" };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  serial(() => handle(msg, sender).then(reply, e => reply({ error: String(e && e.message || e) })));
  return true;
});

chrome.tabs.onActivated.addListener(() => serial(update));
chrome.tabs.onUpdated.addListener((tabId, ch, tab) => {
  if (!ch.url && ch.status !== "complete") return;
  serial(async () => {
    if (ch.url) {
      const { sess, cfg } = await load();
      if (sess && sess.status === "run" && cfg.block && classify(ch.url, cfg, sess.allow) === "distract") blockTab(tabId, ch.url);
    }
    if (tab.active) await update();
  });
});
chrome.windows.onFocusChanged.addListener(() => serial(update));
chrome.idle.onStateChanged.addListener(() => serial(update));
chrome.alarms.onAlarm.addListener(a => serial(async () => {
  await update();
  if (a.name !== ALERT) return;
  const { sess } = await load();
  if (sess && sess.status === "run" && sess.cat === "distract" && !sess.alerted && now() - sess.distractAt >= ALERT_AFTER - 1000) {
    sess.alerted = true; await chrome.storage.local.set({ sess });
    notify("alert", "This tab doesn't count", "Your focus clock has stopped. It starts again when you're back on study.");
  }
}));
chrome.commands.onCommand.addListener(cmd => {
  if (cmd !== "toggle-pause") return;
  serial(async () => { const { sess } = await load(); if (sess) await setStatus(sess.status === "pause" ? "run" : "pause"); });
});
chrome.notifications.onClicked.addListener(id => { chrome.notifications.clear(id); chrome.tabs.create({ url: APP_URL + "?src=ext" }); });
chrome.runtime.onInstalled.addListener(d => serial(async () => {
  const o = await chrome.storage.local.get("cfg");
  const cfg = fixCfg(o.cfg);
  await chrome.storage.local.set({ cfg });
  chrome.idle.setDetectionInterval(cfg.idleMin * 60);
  if (d.reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("options.html?welcome=1") });
  await update();
}));
chrome.runtime.onStartup.addListener(() => serial(async () => {
  const { cfg } = await load(); chrome.idle.setDetectionInterval(cfg.idleMin * 60); await update();
}));
