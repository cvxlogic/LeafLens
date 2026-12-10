import { useLayoutEffect, useRef } from "react";
import { gsap, MQ } from "../../lib/gsap";
import { IMG } from "../../lib/images";
import { ANALYZE_HREF } from "../../lib/routes";
import MagneticButton from "../MagneticButton";

const LINES = ["See What Your Plant", "Is Telling You."];

export default function Hero() {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia(el);

    mm.add(MQ.motion, () => {
      let ready = false;
      const q = gsap.utils.selector(el);

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      tl.from(q(".hero-bg"), {
        opacity: 0,
        duration: 1.2,
        ease: "power2.out",
      })
        .from(
          q(".hero-eyebrow"),
          { y: 18, opacity: 0, duration: 0.8 },
          0.55,
        )
        .from(
          q(".hero-line"),
          {
            yPercent: 115,
            duration: 1.2,
            stagger: 0.14,
            ease: "power4.out",
          },
          0.75,
        )
        .from(
          q(".hero-desc"),
          { y: 20, opacity: 0, duration: 0.9 },
          1.35,
        )
        .from(
          q(".hero-cta"),
          { y: 16, opacity: 0, duration: 0.8, stagger: 0.1 },
          1.55,
        )
        .from(
          q(".hero-clip"),
          {
            clipPath: "inset(100% 0% 0% 0%)",
            duration: 1.6,
            ease: "power4.inOut",
          },
          1.0,
        )
        .from(
          q(".hero-img"),
          { scale: 1.3, duration: 2, ease: "power3.out" },
          1.0,
        )
        // .from(q(".hero-cap"), { opacity: 0, y: 10, duration: 0.8, ease: "power3.out" }, 2.2)
        .call(() => {
          ready = true;
        });

      // Gentle depth on pointer move, once the intro has finished.
      const mm2 = gsap.matchMedia();

      mm2.add(MQ.fine, () => {
        const depth = gsap
          .utils
          .toArray<HTMLElement>("[data-depth]", el)
          .map((node) => ({
            d: Number(node.dataset.depth),
            x: gsap.quickTo(node, "x", {
              duration: 1.1,
              ease: "power3.out",
            }),
            y: gsap.quickTo(node, "y", {
              duration: 1.1,
              ease: "power3.out",
            }),
          }));

        const move = (e: PointerEvent) => {
          if (!ready) return;

          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;

          depth.forEach(({ d, x, y }) => {
            x(nx * d);
            y(ny * d * 0.8);
          });
        };

        window.addEventListener("pointermove", move);

        return () => {
          window.removeEventListener("pointermove", move);
        };
      });

      return () => mm2.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={ref}
      id="top"
      className="relative flex min-h-[100svh] items-center overflow-hidden pb-16 pt-28 lg:pt-24"
    >
      <div
        className="hero-bg pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <div className="grid-faint absolute inset-0" />
        <div className="absolute -right-40 top-10 h-[560px] w-[560px] rounded-full bg-accent/[0.07] blur-3xl" />
        <div className="absolute -left-32 bottom-0 h-[420px] w-[420px] rounded-full bg-accent-2/[0.07] blur-3xl" />
      </div>

      <div className="wrap relative grid items-center gap-14 lg:grid-cols-12 lg:gap-6">
        <div className="relative z-10 lg:col-span-7">
          <p className="hero-eyebrow mono-label mb-7 flex items-center gap-3">
            <span
              className="h-1.5 w-1.5 rounded-full bg-accent-2"
              aria-hidden="true"
            />
            Your personal plant health journal
          </p>

          <h1 className="display text-[clamp(2.3rem,9.2vw,6.5rem)] lg:text-[min(5.9vw,6.9rem)]">
            {LINES.map((line) => (
              <span key={line} className="line-mask">
                <span className="hero-line line-inner">{line}</span>
              </span>
            ))}
          </h1>

          <p className="hero-desc mt-8 max-w-md text-[1.05rem] leading-relaxed text-muted">
            Save a leaf photo, connect it to a garden
            plant and keep your plant records together. Check each leaf against the model’s supported conditions.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <div className="hero-cta">
              <MagneticButton href={ANALYZE_HREF} arrow>
                Save a Leaf Scan
              </MagneticButton>
            </div>

            <div className="hero-cta">
              <MagneticButton href="#how-it-works" variant="ghost">
                Explore How It Works
              </MagneticButton>
            </div>
          </div>
        </div>

        <figure className="relative mx-auto w-full max-w-[420px] lg:col-span-5 lg:max-w-[440px] lg:justify-self-end">
          <div className="hero-clip relative aspect-[5/7] overflow-hidden rounded-sm bg-sand">
            <div data-depth="12" className="absolute -inset-[5%]">
              <img
                src={IMG.hero.src}
                alt={IMG.hero.alt}
                width={IMG.hero.width}
                height={IMG.hero.height}
                className="hero-img h-full w-full object-cover"
                fetchPriority="high"
              />
            </div>
          </div>

          {/* <figcaption className="hero-cap mt-5 flex items-center justify-between border-t border-line pt-4">
            <span className="mono-label">Plant Vision / Fig. 01</span>
            <span className="mono-label text-accent!">Leaf specimen</span>
          </figcaption> */}
        </figure>
      </div>
    </section>
  );
}
