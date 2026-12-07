import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const C = {
  bg: "#0A0A0D", s1: "#121217", s2: "#1A1A21", line: "#26262F",
  red: "#FF3B30", redD: "#E0281E", blue: "#3B8BFF", gold: "#F5C451", green: "#34D07F",
  txt: "#F4F4F6", mut: "#9A9AA6",
};

// Inter Tight and Inter from Google Fonts (SIL Open Font Licence), bundled in public/fonts
// so renders work offline and look the same every time. Both are variable fonts (Latin subset).
loadFont({ family: "Inter Tight", url: staticFile("fonts/InterTight-latin-var.woff2"), weight: "600 800", format: "woff2" });
loadFont({ family: "Inter", url: staticFile("fonts/Inter-latin-var.woff2"), weight: "400 700", format: "woff2" });

export const F = {
  head: `"Inter Tight", Inter, system-ui, sans-serif`,
  body: `Inter, system-ui, sans-serif`,
};
