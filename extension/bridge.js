// Runs only on Outstudy Web. Passes messages between the page and the extension, so the web app can start,
// pause and end laptop sessions and bank the points from sessions you finished from the toolbar.
// The page only ever gets totals (minutes and categories), never the sites you visited.
(() => {
  if (window.__outstudyBridge) return; window.__outstudyBridge = true;
  const V = chrome.runtime.getManifest().version;
  const post = (type, data) => window.postMessage(Object.assign({ src: "outstudy-ext", type, v: V }, data || {}), location.origin);
  const ask = msg => new Promise(res => { try { chrome.runtime.sendMessage(msg, r => res(chrome.runtime.lastError ? null : r)); } catch (e) { res(null); } });
  const push = async () => { const r = await ask({ cmd: "state" }); if (r) post("state", { sess: r.sess, pending: r.pending, cfg: r.cfg }); };
  const ALLOWED = ["start", "pause", "resume", "end", "ack"];
  window.addEventListener("message", async e => {
    if (e.source !== window || e.origin !== location.origin || !e.data || e.data.src !== "outstudy-web") return;
    const d = e.data;
    if (d.type === "ping") { post("hello"); return push(); }
    if (!ALLOWED.includes(d.type)) return;
    const r = await ask({ cmd: d.type, len: d.len, subj: d.subj, ids: d.ids, from: "web" });
    post("reply", { re: d.type, ok: !!(r && !r.error), error: r && r.error ? String(r.error) : "" });
    push();
  });
  try { chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && (ch.sess || ch.log)) push(); }); } catch (e) {}
  post("hello"); push();
})();
