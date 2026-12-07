// 1. Scans public/ and writes src/assets.generated.json (which footage, screens, sfx and music exist, with durations),
//    so missing files show a labelled placeholder instead of crashing the render.
// 2. Writes out/outstudy-master.srt from the voiceover lines in src/script.ts (for YouTube's caption upload).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BEATS, CUTS, voChunks } from "../src/script.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");

const files = {};
const probe = f => { try { return +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim(); } catch { return undefined; } };
for (const dir of ["footage", "screens", "sfx", "music", "brand"]) {
  const d = path.join(pub, dir);
  if (!fs.existsSync(d)) continue;
  for (const name of fs.readdirSync(d)) {
    if (name.startsWith(".") || name.toLowerCase() === "readme.md" || name === "markers.json") continue;
    const rel = dir + "/" + name;
    files[rel] = /\.(mp4|mov|webm|wav|mp3|m4a)$/i.test(name) ? { duration: probe(path.join(d, name)) } : {};
  }
}
const markersFile = path.join(pub, "screens/markers.json");
const markers = fs.existsSync(markersFile) ? JSON.parse(fs.readFileSync(markersFile, "utf8")) : {};
fs.writeFileSync(path.join(root, "src/assets.generated.json"), JSON.stringify({ files, markers }, null, 2));

// SRT from the voiceover lines
const ts = (t) => { const ms = Math.round(t * 1000); const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
let n = 0;
const srt = BEATS.flatMap((b) => voChunks(b).map((c) => `${++n}\n${ts(b.start + c.start)} --> ${ts(b.start + c.end)}\n${c.text}\n`)).join("\n");
fs.mkdirSync(path.join(root, "out"), { recursive: true });
fs.writeFileSync(path.join(root, "out/outstudy-master.srt"), srt);

const want = ["footage/01-phone-grab.mp4", "footage/02-face-down.mp4", "footage/08-library-rivals.mp4"];
const missing = want.filter(w => !files[w]);
const vo = files["footage/voiceover.wav"] ? "voiceover.wav" : Object.keys(files).filter(f => /footage\/vo-\d\d\.wav$/.test(f)).length + " per-beat vo files";
console.log(`assets: ${Object.keys(files).length} files, voiceover: ${vo}. SRT written (${n} cues).`);
if (missing.length) console.log("placeholders will show for: " + missing.join(", "));

// Cut structure for the music generator (scripts/make-music.py)

fs.writeFileSync(path.join(root, "scripts/.cuts.json"), JSON.stringify(CUTS));
