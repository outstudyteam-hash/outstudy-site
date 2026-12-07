import { Config } from "@remotion/cli/config";
Config.setEntryPoint("./src/index.ts");
Config.setVideoImageFormat("jpeg");
Config.setConcurrency(4);
// Only needed on machines that can't download Remotion's own browser (e.g. a locked-down server).
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
