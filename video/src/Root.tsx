import React from "react";
import { Composition, Still } from "remotion";
import { CUTS, FPS, cutFrames } from "./script";
import { SITE_URL } from "./config";
import { OutstudyVideo, VideoProps } from "./Video";
import { Thumbnail } from "./Thumbnail";

// Two sets: with the filmed footage (placeholders until it's filmed) and "NoFootage" (text scenes instead, postable now).
const SETS: [string, boolean][] = [["", false], ["NoFootage", true]];

export const RemotionRoot: React.FC = () => (
  <>
    {SETS.map(([suffix, noFootage]) => (
      <React.Fragment key={suffix || "footage"}>
        <Composition id={"Master916" + suffix} component={OutstudyVideo} width={1080} height={1920} fps={FPS} durationInFrames={cutFrames(CUTS.Master)}
          defaultProps={{ cut: CUTS.Master, landscape: false, siteUrl: SITE_URL, noFootage, track: "master" } satisfies VideoProps} />
        {/* YouTube: upload out/outstudy-master.srt as captions */}
        <Composition id={"Master169" + suffix} component={OutstudyVideo} width={1920} height={1080} fps={FPS} durationInFrames={cutFrames(CUTS.Master)}
          defaultProps={{ cut: CUTS.Master, landscape: true, siteUrl: SITE_URL, noFootage, track: "master" } satisfies VideoProps} />
        <Composition id={"Cut30" + suffix} component={OutstudyVideo} width={1080} height={1920} fps={FPS} durationInFrames={cutFrames(CUTS.Cut30)}
          defaultProps={{ cut: CUTS.Cut30, landscape: false, siteUrl: SITE_URL, noFootage, track: "cut30" } satisfies VideoProps} />
        <Composition id={"Shorts30" + suffix} component={OutstudyVideo} width={1080} height={1920} fps={FPS} durationInFrames={cutFrames(CUTS.Shorts30)}
          defaultProps={{ cut: CUTS.Shorts30, landscape: false, siteUrl: SITE_URL, noFootage, track: "shorts30" } satisfies VideoProps} />
        <Still id={"Thumbnail" + suffix} component={Thumbnail} width={1280} height={720} defaultProps={{ noFootage }} />
      </React.Fragment>
    ))}
    {/* 15 s ad (no filmed clips in it, so one version) */}
    <Composition id="Cut15" component={OutstudyVideo} width={1080} height={1920} fps={FPS} durationInFrames={cutFrames(CUTS.Cut15)}
      defaultProps={{ cut: CUTS.Cut15, landscape: false, siteUrl: SITE_URL, noFootage: true, track: "cut15" } satisfies VideoProps} />
  </>
);
