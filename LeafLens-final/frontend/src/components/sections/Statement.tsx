import { useLayoutEffect, useRef } from "react";
import { gsap, MQ } from "../../lib/gsap";
import { IMG } from "../../lib/images";
import ScrollText from "../ScrollText";
import ImageReveal from "../ImageReveal";

export default function Statement() {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia(el);

    mm.add(`${MQ.motion} and (min-width: 1024px)`, () => {
      const figure = el.querySelector<HTMLElement>(".st-figure");
      if (!figure) return;

      gsap.fromTo(
        figure,
        { yPercent: 8 },
        {
          yPercent: -12,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={ref} className="relative overflow-hidden py-14 md:py-20">
      <div className="wrap relative">
        <ScrollText
          className="relative z-10 text-[clamp(2.1rem,9vw,3.8rem)] md:text-[6.4vw] xl:text-[min(6.4vw,7rem)]"
          lines={[
            "Every garden has",
            "a story worth *keeping*",
            "one plant and",
            "one season at a time.",
          ]}
        />

        <figure className="st-figure mt-14 ml-auto w-[80%] max-w-[360px] md:absolute md:right-[clamp(1.25rem,5vw,5rem)] md:-top-4 md:z-0 md:mt-0 md:w-[28vw] md:max-w-[560px]">
          <ImageReveal
            src={IMG.strip.src}
            alt={IMG.strip.alt}
            width={IMG.strip.width}
            height={IMG.strip.height}
            className="aspect-[5/6] rounded-sm"
            from="bottom"
          />
        </figure>

        <p className="mt-8 max-w-sm text-[1rem] leading-relaxed text-muted md:mt-10">
          Keep plant details, care guidance and leaf photos together in a
          journal you can return to as your garden grows.
        </p>
      </div>
    </section>
  );
}
