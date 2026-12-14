import { APP_URL, normRule } from "./lib.js";

const $ = s => document.querySelector(s);
const send = msg => chrome.runtime.sendMessage(msg);
let cfg = null, saveT = null;

if (new URLSearchParams(location.search).get("welcome")) $("#welcome").hidden = false;
const openApp = e => { e.preventDefault(); chrome.tabs.create({ url: APP_URL + "?src=ext" }); };
$("#openApp").addEventListener("click", openApp); $("#openApp2").addEventListener("click", openApp);

const lines = v => v.split(/\n+/).map(normRule).filter(Boolean);
const fill = () => {
  document.querySelectorAll("input[name=counts]").forEach(r => r.checked = r.value === cfg.counts);
  $("#distract").value = cfg.distract.join("\n"); $("#study").value = cfg.study.join("\n");
  $("#alerts").checked = cfg.alerts; $("#block").checked = cfg.block; $("#idleMin").value = String(cfg.idleMin);
};
const save = async (patch, msg = "Saved.") => {
  const r = await send({ cmd: "cfg", cfg: patch });
  if (r && r.cfg) { cfg = r.cfg; $("#saved").textContent = msg; setTimeout(() => $("#saved").textContent = "", 2500); }
};
document.querySelectorAll("input[name=counts]").forEach(r => r.addEventListener("change", () => save({ counts: r.value })));
$("#alerts").addEventListener("change", e => save({ alerts: e.target.checked }));
$("#block").addEventListener("change", e => save({ block: e.target.checked }));
$("#idleMin").addEventListener("change", e => save({ idleMin: +e.target.value }));
["distract", "study"].forEach(k => {
  $("#" + k).addEventListener("input", () => { clearTimeout(saveT); saveT = setTimeout(() => save({ [k]: lines($("#" + k).value) }), 600); });
  $("#" + k).addEventListener("blur", () => { const v = lines($("#" + k).value); save({ [k]: v }).then(() => { $("#" + k).value = cfg[k].join("\n"); }); });
});
$("#reset").addEventListener("click", async () => { const d = await send({ cmd: "defaults" }); await save({ distract: d.cfg.distract, study: d.cfg.study }, "Default sites restored."); fill(); });
$("#clear").addEventListener("click", async () => { await send({ cmd: "clear" }); $("#saved").textContent = "History cleared."; });

send({ cmd: "state" }).then(r => { cfg = r.cfg; fill(); });
