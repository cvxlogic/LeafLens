import { useLayoutEffect, useRef } from "react";
import { gsap, MQ } from "../lib/gsap";
import { IMG } from "../lib/images";

/** Near full-bleed image: expands on scroll, zooms on hover, overlay text drifts with the pointer. */
export default function LeafShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const mm = gsap.matchMedia(el);

    mm.add(MQ.motion, () => {
      // frame expands from inset to near full width
      gsap.fromTo(".ls-frame", { clipPath: "inset(0% 7% 0% 7% round 28px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none",
        scrollTrigger: { trigger: el, start: "top 85%", end: "top 15%", scrub: true },
      });
      gsap.fromTo(".ls-par", { yPercent: -6 }, {
        yPercent: 6, ease: "none",
        scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
      });
      gsap.from(".ls-text > *", {
        y: 26, opacity: 0, duration: 1, stagger: 0.12, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 45%", once: true },
      });
    });

    mm.add(`${MQ.fine} and ${MQ.motion}`, () => {
      const frame = el.querySelector<HTMLElement>(".ls-frame")!;
      const img = el.querySelector<HTMLElement>(".ls-img")!;
      const tx = gsap.quickTo(".ls-text", "x", { duration: 1, ease: "power3.out" });
      const ty = gsap.quickTo(".ls-text", "y", { duration: 1, ease: "power3.out" });
      const lx = gsap.quickTo(".ls-tag", "x", { duration: 1.2, ease: "power3.out" });
      const ly = gsap.quickTo(".ls-tag", "y", { duration: 1.2, ease: "power3.out" });
      const enter = () => gsap.to(img, { scale: 1.05, duration: 1.6, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = frame.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        tx(nx * -22); ty(ny * -14); lx(nx * 14); ly(ny * 10);
      };
      const leave = () => { gsap.to(img, { scale: 1, duration: 1.6, ease: "power3.out" }); tx(0); ty(0); lx(0); ly(0); };
      frame.addEventListener("pointerenter", enter);
      frame.addEventListener("pointermove", move);
      frame.addEventListener("pointerleave", leave);
      return () => {
        frame.removeEventListener("pointerenter", enter);
        frame.removeEventListener("pointermove", move);
        frame.removeEventListener("pointerleave", leave);
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={sectionRef} aria-label="Plant vision showcase" className="relative py-10 md:py-20">
      <div className="ls-frame relative h-[72vh] min-h-[440px] overflow-hidden bg-sand md:h-[88vh]">
        <div className="ls-par absolute inset-0 scale-[1.14]">
          <img src={IMG.showcase.src} alt={IMG.showcase.alt} width={IMG.showcase.width} height={IMG.showcase.height}
            className="ls-img h-full w-full object-cover object-[60%_50%]" loading="lazy" decoding="async" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" aria-hidden="true" />

        <div className="ls-tag absolute left-5 top-5 md:left-10 md:top-10">
          <span className="mono-label inline-block rounded-full border border-white/50 bg-white/85 px-4 py-2 text-ink! backdrop-blur-sm">
            Plant Vision / 01
          </span>
        </div>

        <div className="ls-text absolute bottom-7 left-5 right-5 md:bottom-14 md:left-14 md:right-14">
          <p className="mono-label mb-4 text-white/80!">Visual evidence</p>
          <p className="display max-w-4xl text-[clamp(2rem,5.4vw,5.2rem)] text-white">
            Every leaf carries a pattern worth reading.
          </p>
        </div>
      </div>
    </section>
  );
}
