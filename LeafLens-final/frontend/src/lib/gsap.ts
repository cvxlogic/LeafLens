import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register once, import from here everywhere.
gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  fine: "(hover: hover) and (pointer: fine)",
  desktop: "(min-width: 1024px)",
} as const;