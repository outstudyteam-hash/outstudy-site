// Renders every cut (with footage/placeholders, and the no-footage set), the thumbnails, normalises loudness
// to -14 LUFS, and exports the caption file. Usage: npm run render:all   (ONLY=Cut30,Shorts30 to render some)
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = path.join(root, "node_modules/.bin/remotion");
const run = (args) => execFileSync(bin, args, { cwd: root, stdio: "inherit" });
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const videos = [
  ["Master916", "outstudy-master-916.mp4"], ["Master169", "outstudy-master-169.mp4"],
  ["Cut30", "outstudy-cut30.mp4"], ["Shorts30", "outstudy-shorts30.mp4"],
  ["Master916NoFootage", "outstudy-master-916-nofootage.mp4"], ["Master169NoFootage", "outstudy-master-169-nofootage.mp4"],
  ["Cut30NoFootage", "outstudy-cut30-nofootage.mp4"], ["Shorts30NoFootage", "outstudy-shorts30-nofootage.mp4"], ["Cut15", "outstudy-cut15.mp4"],
];
const stills = [["Thumbnail", "outstudy-thumbnail.png"], ["ThumbnailNoFootage", "outstudy-thumbnail-nofootage.png"]];
execFileSync("node", ["scripts/prepare.mjs"], { cwd: root, stdio: "inherit" });
try { execFileSync("python3", ["scripts/make-music.py"], { cwd: root, stdio: "inherit" }); } catch { console.log("music: python3 with numpy and scipy is needed to compose the score; using whatever is in public/music"); }
const done = [];
for (const [id, file] of videos) {
  if (only && !only.includes(id)) continue;
  run(["render", id, "out/" + file, "--log=error"]);
  done.push("out/" + file);
}
for (const [id, file] of stills) if (!only || only.includes(id)) run(["still", id, "out/" + file, "--log=error"]);
if (done.length) execFileSync("node", ["scripts/loudnorm.mjs", ...done], { cwd: root, stdio: "inherit" });
