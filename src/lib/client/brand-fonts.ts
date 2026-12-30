import { Alegreya, Anton, Fraunces, Hanken_Grotesk, Inter, Nunito, Source_Sans_3 } from "next/font/google";

const alegreya = Alegreya({ subsets: ["latin"], preload: false, display: "swap" });
const anton = Anton({ subsets: ["latin"], weight: "400", preload: false, display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], preload: false, display: "swap" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], preload: false, display: "swap" });
const inter = Inter({ subsets: ["latin"], preload: false, display: "swap" });
const nunito = Nunito({ subsets: ["latin"], preload: false, display: "swap" });
const sourceSans = Source_Sans_3({ subsets: ["latin"], preload: false, display: "swap" });

export const BRAND_FONTS: Record<string, string> = {
  Alegreya: alegreya.style.fontFamily,
  Anton: anton.style.fontFamily,
  Fraunces: fraunces.style.fontFamily,
  "Hanken Grotesk": hanken.style.fontFamily,
  Inter: inter.style.fontFamily,
  Nunito: nunito.style.fontFamily,
  "Source Sans 3": sourceSans.style.fontFamily,
};
