// Saves frames at 0:02, 0:09, 0:13, 0:19, 0:24, 0:30, 0:37, 0:45, 0:57, 0:68 of each rendered cut into ../checks/video/
// plus a contact sheet per cut. Run after `npm run render:all`.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(root, "../checks/video");
fs.mkdirSync(out, { recursive: true });
const times = [1, 5, 8, 11, 16, 21, 27, 34, 40, 46, 53, 58, 63];
const files = { Master916: "outstudy-master-916.mp4", Master169: "outstudy-master-169.mp4", Cut30: "outstudy-cut30.mp4", Shorts30: "outstudy-shorts30.mp4",
  Master916NoFootage: "outstudy-master-916-nofootage.mp4", Master169NoFootage: "outstudy-master-169-nofootage.mp4",
  Cut30NoFootage: "outstudy-cut30-nofootage.mp4", Shorts30NoFootage: "outstudy-shorts30-nofootage.mp4", Cut15: "outstudy-cut15.mp4" };
for (const [c, f] of Object.entries(files)) {
  const src = path.join(root, "out", f);
  if (!fs.existsSync(src)) { console.log("skip", c, "(not rendered)"); continue; }
  const len = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).toString();
  const shots = [];
  for (const t of times.filter(t => t < len - 0.5)) {
    const file = path.join(out, `${c}-${String(t).padStart(2, "0")}s.jpg`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(t), "-i", src, "-frames:v", "1", "-q:v", "3", file]);
    shots.push(file);
  }
  const h = c.startsWith("Master169") ? 360 : 640;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...shots.flatMap(s => ["-i", s]), "-filter_complex",
    shots.map((_, i) => `[${i}]scale=-2:${h}[s${i}]`).join(";") + ";" + shots.map((_, i) => `[s${i}]`).join("") + `hstack=inputs=${shots.length}`,
    "-q:v", "3", path.join(out, `${c}-sheet.jpg`)]);
  const audio = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_name", "-of", "csv=p=0", src]).toString().trim();
  console.log(`${c}: ${len.toFixed(2)}s, audio ${audio || "none"}, ${shots.length} frames -> checks/video/${c}-sheet.jpg`);
}
