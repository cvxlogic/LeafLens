
import { useLayoutEffect, useRef } from "react";

import { gsap, MQ } from "../../lib/gsap";
import { IMG } from "../../lib/images";
import { ANALYZE_HREF } from "../../lib/routes";

import MagneticButton from "../MagneticButton";

export default function FinalCTA() {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;

    if (!el) return;

    const mm = gsap.matchMedia(el);

    mm.add(MQ.motion, () => {
      const image = el.querySelector<HTMLElement>(".cta-img");
      const lines = el.querySelectorAll<HTMLElement>(".cta-line");
      const button = el.querySelector<HTMLElement>(".cta-btn");

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top 65%",
          once: true,
        },
        defaults: {
          ease: "power4.out",
        },
      });

      if (image) {
        tl.from(
          image,
          {
            scale: 1.18,
            duration: 2,
            ease: "power3.out",
          },
          0,
        );
      }

      if (lines.length) {
        tl.from(
          lines,
          {
            yPercent: 115,
            duration: 1.2,
            stagger: 0.14,
          },
          0.2,
        );
      }

      if (button) {
        tl.from(
          button,
          {
            y: 18,
            opacity: 0,
            duration: 0.8,
          },
          "-=0.6",
        );
      }

      return () => {
        tl.kill();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={ref}
      id="analyze"
      className="
        relative isolate flex flex-col
        overflow-hidden
        border-t border-line bg-paper
        lg:h-[min(50vw,88vh)]
        lg:min-h-[520px]
      "
    >
      {/* Background image */}
      <div
        className="
          relative order-2
          aspect-[16/9] w-full
          overflow-hidden
          lg:absolute lg:inset-0
          lg:aspect-auto
        "
      >
        <img
          src={IMG.cta.src}
          alt={IMG.cta.alt}
          width={IMG.cta.width}
          height={IMG.cta.height}
          className="
            cta-img h-full w-full
            object-cover object-[60%_50%]
          "
          loading="lazy"
          decoding="async"
        />

        {/* Desktop image overlay */}
        <div
          className="
            pointer-events-none absolute inset-0 hidden
            bg-[linear-gradient(90deg,rgba(8,16,10,0.78)_0%,rgba(8,16,10,0.5)_30%,rgba(8,16,10,0)_56%)]
            lg:block
          "
          aria-hidden="true"
        />
      </div>

      {/* CTA content */}
      <div
        className="
          wrap relative z-10 order-1
          py-12
          lg:absolute lg:inset-0
          lg:flex lg:items-center
          lg:py-0
        "
      >
        <div>
          <h2
            className="
              display
              text-[clamp(2.6rem,10vw,5rem)]
              text-ink
              lg:text-[min(4.4vw,5rem)]
              lg:text-white
            "
          >
            <span className="line-mask">
              <span className="cta-line line-inner">
                Give your plant
              </span>
            </span>

            <span className="line-mask">
              <span className="cta-line line-inner">
                a closer look.
              </span>
            </span>
          </h2>

          <div className="mt-8">
            <MagneticButton
              href={ANALYZE_HREF}
              arrow
              className="cta-btn"
            >
              Analyze a Leaf
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}
