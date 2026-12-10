
import { useLayoutEffect, useRef } from "react";
import { gsap, MQ } from "../../lib/gsap";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import leafImg from "../../assets/images/analysis-leaf.jpg";

const ZOOM = 2;

// Positions are fractions of the original leaf image.
const STOPS = [
  {
    fx: 0.33,
    fy: 0.34,
    label: "Clear lighting",
    text: "Natural, even light makes the leaf easier to see in your saved photo.",
  },
  {
    fx: 0.74,
    fy: 0.33,
    label: "Leaf surface",
    text: "Keep the main leaf surface in frame and avoid covering it with your fingers.",
  },
  {
    fx: 0.8,
    fy: 0.55,
    label: "Visible marks",
    text: "If you see spots or colour changes, keep them in focus for your record.",
  },
  {
    fx: 0.7,
    fy: 0.72,
    label: "Leaf edges",
    text: "Include the full outline of the leaf and keep visible spots in focus.",
  },
];

export default function ImageAnalysis() {
  const ref = useRef<HTMLElement | null>(null);

  const pinned = useMediaQuery(
    `(min-width: 1024px) and ${MQ.motion}`,
  );

  useLayoutEffect(() => {
    const el = ref.current;

    if (!el) return;

    const stage = el.querySelector<HTMLElement>(".an-frame");
    const lens = el.querySelector<HTMLElement>(".an-lens");
    const lensImg =
      el.querySelector<HTMLImageElement>(".an-lens-img");

    const readouts = gsap.utils.toArray<HTMLElement>(
      ".an-readout",
      el,
    );

    const bar = el.querySelector<HTMLElement>(".an-bar");

    const titleInners =
      el.querySelectorAll<HTMLElement>(".an-title-inner");

    if (!stage || !lens || !lensImg) return;

    const state = {
      fx: STOPS[0].fx,
      fy: STOPS[0].fy,
    };

    // Keep the lens and magnified image perfectly aligned.
    const update = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;

      if (!w || !h) return;

      const diameter = Math.min(
        w * 0.34,
        280,
        h * 0.48,
      );

      const radius = diameter / 2;

      // Keep the lens completely inside the image frame.
      const cx = gsap.utils.clamp(
        radius,
        w - radius,
        state.fx * w,
      );

      const cy = gsap.utils.clamp(
        radius,
        h - radius,
        state.fy * h,
      );

      gsap.set(lens, {
        width: diameter,
        height: diameter,
        x: cx - radius,
        y: cy - radius,
        transformOrigin: "center center",
      });

      // Magnified image follows the exact same focal point.
      gsap.set(lensImg, {
        width: w * ZOOM,
        height: h * ZOOM,
        x: -(cx * ZOOM - radius),
        y: -(cy * ZOOM - radius),
      });
    };

    // Recalculate the lens whenever the image frame changes size.
    let resizeObserver: ResizeObserver | null = null;

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(update);
      resizeObserver.observe(stage);
    } else {
      window.addEventListener("resize", update);
    }

    const ctx = gsap.context(() => {
      update();

      // Reduced motion: show a still magnified disease region.
      if (!window.matchMedia(MQ.motion).matches) {
        state.fx = STOPS[1].fx;
        state.fy = STOPS[1].fy;

        update();

        gsap.set(readouts, {
          autoAlpha: (i: number) => (i === 1 ? 1 : 0),
          y: 0,
        });

        gsap.set(bar, {
          scaleX: 1 / STOPS.length,
        });

        return;
      }

      gsap.set(readouts, {
        autoAlpha: (i: number) => (i === 0 ? 1 : 0),
        y: 0,
      });

      // Section entrance animation.
      const enter = {
        trigger: el,
        start: "top 70%",
        once: true,
      };

      gsap.fromTo(
        stage,
        {
          clipPath: "inset(0% 0% 0% 100%)",
        },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 1.5,
          ease: "power4.inOut",
          scrollTrigger: enter,
        },
      );

      gsap.fromTo(
        lens,
        {
          scale: 0.4,
          opacity: 0,
        },
        {
          scale: 1,
          opacity: 1,
          duration: 1.2,
          delay: 0.6,
          ease: "power3.out",
          scrollTrigger: enter,
        },
      );

      if (titleInners.length) {
        gsap.from(titleInners, {
          yPercent: 115,
          duration: 1.1,
          stagger: 0.12,
          ease: "power4.out",
          scrollTrigger: enter,
        });
      }

      // Scroll-driven lens journey.
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: pinned ? "top top" : "top 70%",
          end: pinned ? "+=280%" : "bottom 40%",
          pin: pinned,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // Initial pause before analysis starts.
      tl.to({}, { duration: 0.6 });

      STOPS.forEach((stop, i) => {
        if (i > 0) {
          const position = tl.duration();

          // Move magnification to the next region.
          tl.to(
            state,
            {
              fx: stop.fx,
              fy: stop.fy,
              duration: 1.1,
              ease: "power2.inOut",
              onUpdate: update,
            },
            position,
          );

          // Hide previous readout.
          tl.to(
            readouts[i - 1],
            {
              autoAlpha: 0,
              y: -18,
              duration: 0.3,
              ease: "power2.in",
            },
            position,
          );

          // Show current readout.
          tl.fromTo(
            readouts[i],
            {
              autoAlpha: 0,
              y: 18,
            },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.4,
              ease: "power2.out",
            },
            position + 0.75,
          );
        }

        // Small pause at each inspection point.
        tl.to({}, { duration: 0.9 });
      });

      // Progress indicator.
      if (bar) {
        const totalDuration = tl.duration();

        tl.fromTo(
          bar,
          {
            scaleX: 0,
          },
          {
            scaleX: 1,
            duration: totalDuration,
            ease: "none",
          },
          0,
        );
      }
    }, el);

    return () => {
      resizeObserver?.disconnect();

      window.removeEventListener("resize", update);

      ctx.revert();
    };
  }, [pinned]);

  return (
    <section
      ref={ref}
      className={
        pinned
          ? "relative h-screen overflow-hidden bg-paper"
          : "bg-paper py-24"
      }
    >
      <div
        className={`
          wrap grid items-center gap-10
          lg:grid-cols-12 lg:gap-12
          ${pinned ? "h-full pt-20" : ""}
        `}
      >
        {/* Text and analysis readouts */}
        <div className="lg:col-span-4">
          <h2 className="display text-[clamp(2.2rem,4vw,3.8rem)]">
            <span className="line-mask">
              <span className="an-title-inner line-inner">
                Looking closer,
              </span>
            </span>

            <span className="line-mask">
              <span className="an-title-inner line-inner text-accent">
              for a useful scan.
              </span>
            </span>
          </h2>

          <div className="relative mt-10 h-[150px]">
            {STOPS.map((stop) => (
              <article
                key={stop.label}
                className="an-readout absolute inset-x-0 top-0"
              >
                <p className="mono-label text-accent!">
                  {stop.label}
                </p>

                <p className="mt-3 max-w-xs text-[1.05rem] leading-relaxed text-ink">
                  {stop.text}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-4 h-px w-full max-w-xs bg-ink/15">
            <div className="an-bar h-full origin-left scale-x-0 bg-accent" />
          </div>

          <p className="mt-5 max-w-xs text-xs text-muted">
            Photo guide illustration — upload your own leaf in the dashboard for a prediction.
          </p>
        </div>

        {/* Original leaf image and magnifying lens */}
        <div className="lg:col-span-8">
          <div className="an-frame relative aspect-[800/660] w-full overflow-hidden rounded-sm bg-sand lg:max-h-[72vh]">
            <img
              src={leafImg}
              alt="A leaf with dark brown lesions across its right half, shown muted so the magnifying lens stands out."
              width={800}
              height={660}
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                filter:
                  "grayscale(0.7) brightness(0.97) contrast(0.95)",
              }}
              loading="lazy"
              decoding="async"
            />

            {/* Magnifying lens */}
            <div className="an-lens pointer-events-none absolute left-0 top-0">
              <div className="lens-ring absolute -inset-3 rounded-full border border-dashed border-accent/60" />

              <div
                className="
                  relative h-full w-full
                  overflow-hidden rounded-full
                  border-2 border-white
                  shadow-[0_0_0_6px_rgba(79,70,229,0.18),0_30px_60px_-20px_rgba(17,24,39,0.5)]
                "
              >
                <img
                  src={leafImg}
                  alt=""
                  aria-hidden="true"
                  className="
                    an-lens-img
                    absolute left-0 top-0
                    max-w-none object-cover
                  "
                  style={{
                    filter: "saturate(1.3) contrast(1.06)",
                  }}
                  loading="lazy"
                  decoding="async"
                />

                {/* Lens crosshair */}
                <span className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 bg-white/90" />

                <span className="absolute left-1/2 top-1/2 h-4 w-px -translate-y-1/2 bg-white/90" />
              </div>

              <span className="mono-label absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-white/90 px-2 py-1 text-[0.58rem]!">
                ×{ZOOM} magnified
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
