// Two-pass loudness normalisation to the level social platforms play at: -14 LUFS integrated, -1.5 dBTP peak.
// The video stream is copied untouched. Usage: node scripts/loudnorm.mjs out/a.mp4 out/b.mp4 ...
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
const TARGET = { I: -14, TP: -1.5, LRA: 11 };
for (const file of process.argv.slice(2)) {
  const pass1 = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-af", `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" });
  const m = pass1.stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  if (!m) { console.error("loudnorm: could not measure " + file); process.exit(1); }
  const j = JSON.parse(m[0]);
  const tmp = file.replace(/\.mp4$/, ".norm.mp4");
  const af = `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000,alimiter=limit=0.83:level=0:attack=2:release=50`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp]);
  fs.renameSync(tmp, file);
  const check = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-af", "loudnorm=print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  const after = check ? JSON.parse(check[0]) : {};
  console.log(`${file}: ${(+j.input_i).toFixed(1)} -> ${(+after.input_i).toFixed(1)} LUFS, peak ${(+after.input_tp).toFixed(1)} dBTP`);
}
