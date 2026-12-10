
import { useEffect } from "react";
import { ScrollTrigger } from "../lib/gsap";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";


import Hero from "../components/sections/Hero";
import Statement from "../components/sections/Statement";
import Workflow from "../components/sections/Workflow";
import ImageAnalysis from "../components/sections/ImageAnalysis";
import WhyLeafLens from "../components/sections/WhyLeafLens";
import FinalCTA from "../components/sections/FinalCTA";

export default function Landing() {
  useEffect(() => {
    let active = true;

    const refresh = () => {
      if (!active) return;

      requestAnimationFrame(() => {
        if (active) {
          ScrollTrigger.refresh();
        }
      });
    };

    const handleLoad = () => {
      refresh();
    };

    if (document.readyState === "complete") {
      refresh();
    } else {
      window.addEventListener("load", handleLoad, {
        once: true,
      });
    }

    // Refresh when web fonts finish loading.
    if (document.fonts?.ready) {
      document.fonts.ready.then(refresh).catch(() => {
        // Keep the page usable if font loading fails.
      });
    }

    return () => {
      active = false;

      window.removeEventListener("load", handleLoad);
    };
  }, []);

  return (
    <>
      <a
        href="#main"
        className="
          sr-only
          focus:not-sr-only
          focus:fixed
          focus:left-4
          focus:top-4
          focus:z-[60]
          focus:rounded-full
          focus:bg-ink
          focus:px-4
          focus:py-2
          focus:text-white
        "
      >
        Skip to content
      </a>

      <Navbar />

      <main id="main">
        <Hero />

        <Statement />

        <Workflow />

        <ImageAnalysis />

        <WhyLeafLens />

        <FinalCTA />
      </main>

      <Footer />
    </>
  );
}
