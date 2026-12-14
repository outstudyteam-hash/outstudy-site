import { hostOf, clock, APP_URL } from "./lib.js";

const $ = s => document.querySelector(s);
const target = new URLSearchParams(location.search).get("u") || "";
const host = hostOf(target);
const safe = /^https?:\/\//i.test(target) ? target : "";
if (host) $("#why").textContent = host + " is on your distracting list, and you're locked in.";

const show = async () => {
  const r = await chrome.runtime.sendMessage({ cmd: "state" });
  const s = r && r.sess;
  if (!s) { $("#prog").textContent = "Your session has ended."; $("#allow").textContent = "Go to " + (host || "the site"); return; }
  $("#prog").textContent = clock(s.focus) + " of " + clock(s.len * 60000) + " focused";
};
show(); setInterval(show, 5000);

// Close this tab (going "back" would only reopen the blocked site); if it's the last tab, open Outstudy instead
$("#back").addEventListener("click", async () => {
  const me = await chrome.tabs.getCurrent();
  const others = me ? await chrome.tabs.query({ windowId: me.windowId }) : [];
  if (me && others.length > 1) chrome.tabs.remove(me.id); else location.replace(APP_URL + "?src=ext");
});
$("#allow").addEventListener("click", async () => {
  if (!safe) return;
  await chrome.runtime.sendMessage({ cmd: "allow", url: safe });
  location.replace(safe);
});
