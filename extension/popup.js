import { APP_URL, CATS, classify, counts, hostOf, fmt, clock } from "./lib.js";

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const send = msg => chrome.runtime.sendMessage(msg);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const COL = { study: "#34D07F", other: "#3B8BFF", away: "#3B8BFF", distract: "#F5C451", idle: "#3A3A45", paused: "#3A3A45" };

let len = 25, state = null, tab = null, seenDone = false;
const openApp = () => chrome.tabs.create({ url: APP_URL + "?src=ext" });
$("#openApp").addEventListener("click", e => { e.preventDefault(); openApp(); });

$$(".chip").forEach(c => c.addEventListener("click", () => {
  len = +c.dataset.m; $$(".chip").forEach(x => x.setAttribute("aria-pressed", x === c)); $("#go").textContent = "Lock in for " + len + " focused min";
}));
$("#go").addEventListener("click", async () => { const r = await send({ cmd: "start", len, subj: $("#subj").value }); if (r && r.error) alertLine(r.error); refresh(); });
$("#subj").addEventListener("keydown", e => { if (e.key === "Enter") $("#go").click(); });
$("#pause").addEventListener("click", async () => { await send({ cmd: state.sess.status === "pause" ? "resume" : "pause" }); refresh(); });
$("#end").addEventListener("click", async () => {
  const b = $("#end");
  if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Sure? Scores 0"; setTimeout(() => { delete b.dataset.sure; b.textContent = "End (scores 0)"; }, 4000); return; }
  await send({ cmd: "end" }); refresh();
});
const mark = async as => { const r = await send({ cmd: "mark", url: tab && tab.url, as }); if (r && r.ok) alertLine(r.rule + (as === "study" ? " now counts as study." : " is now on your distracting list.")); refresh(); };
$("#markStudy").addEventListener("click", () => mark("study"));
$("#markDistract").addEventListener("click", () => mark("distract"));
$("#bank").addEventListener("click", openApp);
$("#again").addEventListener("click", () => { seenDone = true; render(); });

const alertLine = msg => { const n = $("#rule"); n.textContent = msg; n.style.color = "#fff"; };

function here(box, sess) {
  box.textContent = "";
  const h = tab && hostOf(tab.url);
  if (!h) { box.append(el("span", "k", "This tab: a browser page"), el("span", "tag n", "Counts")); return; }
  const cat = classify(tab.url, state.cfg, sess ? sess.allow : []);
  const c = counts(cat, state.cfg);
  const b = el("b", null, h); b.title = h;
  box.append(b, el("span", "tag " + (cat === "distract" ? "a" : c ? "g" : "n"), cat === "distract" ? "Stops the clock" : c ? (cat === "study" ? "Study · counts" : "Counts") : "Doesn't count"));
  $("#markRow").hidden = !sess;
  $("#markStudy").hidden = cat === "study"; $("#markDistract").hidden = cat === "distract";
}

function render() {
  if (!state) return;
  const s = state.sess, last = state.last;
  const showDone = !s && last && Date.now() - last.at < 10 * 60000 && !seenDone;
  $("#idle").hidden = !!s || showDone; $("#run").hidden = !s; $("#done").hidden = !showDone;
  if (s) {
    const proj = s.focus + (s.counting ? Date.now() - s.at : 0), f = Math.min(s.len * 60000, proj);
    $("#rSubj").textContent = s.subj ? "Locked in · " + s.subj : "Locked in";
    $("#clk").textContent = clock(f); $("#of").textContent = "of " + clock(s.len * 60000) + " focused";
    $("#bar").style.width = Math.round(100 * f / (s.len * 60000)) + "%";
    const st = $("#st");
    const txt = s.status === "pause" ? "Paused. The clock waits for you." : s.cat === "idle" ? "Away from keyboard. Not counting." :
      s.cat === "distract" ? "Distracting site. Not counting." : s.counting ? "Counting" : CATS[s.cat] + " don't count in study-only mode.";
    st.textContent = txt; st.style.setProperty("--c", s.status === "pause" || s.cat === "idle" ? "#6B6B76" : s.cat === "distract" || !s.counting ? "#F5C451" : "#FF3B30");
    $("#pause").textContent = s.status === "pause" ? "Resume" : "Pause";
    const parts = [["study", s.acc.study], ["other", (s.acc.other || 0) + (s.acc.away || 0)], ["distract", s.acc.distract], ["idle", (s.acc.idle || 0) + (s.acc.paused || 0)]].filter(p => p[1] > 30000);
    const tot = parts.reduce((a, p) => a + p[1], 0) || 1, split = $("#split"), lg = $("#legend");
    split.textContent = ""; lg.textContent = "";
    parts.forEach(([k, v]) => {
      const i = el("i"); i.style.width = (100 * v / tot) + "%"; i.style.background = COL[k]; split.appendChild(i);
      const sp = el("span", null, (k === "other" ? "Other sites and apps" : k === "idle" ? "Paused or away" : CATS[k]) + " " + fmt(v)); sp.style.setProperty("--c", COL[k]); lg.appendChild(sp);
    });
    here($("#hereRun"), s);
  } else if (showDone) {
    const r = last.rec;
    $("#resBig").textContent = r.ok ? "+" + r.m : "0"; $("#resBig").className = "res " + (r.ok ? "win" : "zero");
    $("#resTxt").textContent = r.ok ? r.m + " focused minutes" + (r.s ? " on " + r.s : "") + ". Your points go into Outstudy Web next time you open it." : r.why + " This session scores zero.";
    hostList($("#resHosts"), last.hosts);
  } else {
    here($("#hereIdle"), null);
    $("#lastCard").hidden = !last;
    if (last) { const r = last.rec; $("#lastTxt").textContent = (r.ok ? "+" + r.m + " · " : "0 · ") + (r.s || "Untitled") + " · " + new Date(r.t).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" }); hostList($("#lastHosts"), last.hosts.slice(0, 4)); }
  }
}
function hostList(ul, hosts) {
  ul.textContent = "";
  (hosts || []).forEach(x => { const li = el("li"); li.append(el("span", null, x.h), el("span", x.c === "distract" ? "k" : null, x.m + "m" + (x.c === "distract" ? " · not counted" : ""))); ul.appendChild(li); });
}

async function refresh() {
  const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  tab = t || null;
  state = await send({ cmd: "state" });
  render();
}
refresh();
setInterval(() => { if (state && state.sess) render(); }, 1000);
setInterval(refresh, 5000);
