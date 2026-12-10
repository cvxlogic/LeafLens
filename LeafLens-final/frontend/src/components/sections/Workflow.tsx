
import { useLayoutEffect, useRef } from "react";
import { gsap, ScrollTrigger, MQ } from "../../lib/gsap";
import { useMediaQuery } from "../../hooks/useMediaQuery";

import captureImg from "../../assets/images/step-capture.jpg";
import analyzeImg from "../../assets/images/step-analyze.jpg";
import understandImg from "../../assets/images/step-understand.jpg";

const STEPS = [
  {
    n: "01",
    title: "Capture",
    text: "Add one clear leaf photo.",
    sub: "Keep the leaf in focus and use natural light.",
    img: captureImg,
    w: 1500,
    h: 1000,
    alt: "A leaf with brown lesions photographed in sunlight, as it would be uploaded to LeafLens.",
  },
  {
    n: "02",
    title: "Organise",
    text: "Save the photo as a scan.",
    sub: "Your upload is saved to your account and linked to a garden plant if you choose one.",
    img: analyzeImg,
    w: 1500,
    h: 844,
    alt: "A leaf surrounded by a glass ring with magnified lesion insets, showing the analysis stage.",
  },
  {
    n: "03",
    title: "Review",
    text: "Return to your saved scan history.",
    sub: "Review the predicted condition for each leaf in History.",
    img: understandImg,
    w: 1500,
    h: 844,
    alt: "A leaf with a magnified circular view of its lesion region, representing the result stage.",
  },
];

export default function Workflow() {
  const ref = useRef<HTMLElement | null>(null);

  const horizontal = useMediaQuery(
    `(min-width: 1024px) and ${MQ.motion}`,
  );

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Keep the section static when reduced motion is preferred.
    if (!window.matchMedia(MQ.motion).matches) return;

    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>(
        ".wf-panel",
        el,
      );

      // Each panel animates its number, title, text and image independently.
      const build = (
        panel: HTMLElement,
        trigger: gsap.DOMTarget,
        st: ScrollTrigger.Vars,
      ) => {
        const q = gsap.utils.selector(panel);

        gsap.timeline({
          defaults: {
            ease: "power3.out",
          },
          scrollTrigger: {
            trigger,
            ...st,
          },
        })
          .from(q(".wf-num"), {
            xPercent: -40,
            opacity: 0,
            duration: 1.1,
          })
          .from(
            q(".wf-title-inner"),
            {
              yPercent: 115,
              duration: 1.1,
              ease: "power4.out",
            },
            0.1,
          )
          .from(
            q(".wf-desc"),
            {
              y: 26,
              opacity: 0,
              duration: 0.9,
              stagger: 0.12,
            },
            0.4,
          )
          .from(
            q(".wf-frame"),
            {
              clipPath: horizontal
                ? "inset(0% 0% 0% 100%)"
                : "inset(0% 0% 100% 0%)",
              duration: 1.5,
              ease: "power4.inOut",
            },
            0,
          )
          .from(
            q(".wf-img"),
            {
              scale: 1.3,
              duration: 2,
            },
            0,
          );
      };

      if (horizontal) {
        const track = el.querySelector<HTMLElement>(
          ".wf-track",
        );

        if (!track) return;

        const tabs = gsap.utils.toArray<HTMLElement>(
          ".wf-tab",
          el,
        );

        const dist = () =>
          Math.max(0, track.scrollWidth - track.clientWidth);

        const slide = gsap.to(track, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: () => `+=${dist()}`,
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Progress line.
        const progress = el.querySelector<HTMLElement>(
          ".wf-progress",
        );

        if (progress) {
          gsap.fromTo(
            progress,
            {
              scaleX: 1 / STEPS.length,
            },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top top",
                end: () => `+=${dist()}`,
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        panels.forEach((panel, index) => {
          // First panel enters as the section arrives.
          // Remaining panels animate as they slide into view.
          if (index === 0) {
            build(panel, el, {
              start: "top 70%",
              toggleActions: "play none none none",
            });
          } else {
            build(panel, panel, {
              containerAnimation: slide,
              start: "left 78%",
              toggleActions: "play none none reverse",
            });
          }

          // Slow drift of the image inside its frame.
          const drift = panel.querySelector<HTMLElement>(
            ".wf-drift",
          );

          if (drift) {
            gsap.fromTo(
              drift,
              {
                xPercent: -5,
              },
              {
                xPercent: 5,
                ease: "none",
                scrollTrigger: {
                  trigger: panel,
                  containerAnimation: slide,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                },
              },
            );
          }

          // Highlight the active step in the bottom navigation.
          ScrollTrigger.create({
            trigger: panel,
            containerAnimation: slide,
            start: "left 60%",
            end: "right 60%",
            onToggle: (self) => {
              if (self.isActive) {
                gsap.to(tabs, {
                  opacity: (tabIndex: number) =>
                    tabIndex === index ? 1 : 0.35,
                  duration: 0.4,
                });
              }
            },
          });
        });

        gsap.set(tabs, {
          opacity: (index: number) =>
            index === 0 ? 1 : 0.35,
        });
      } else {
        // Stacked layout for smaller screens.
        panels.forEach((panel) => {
          build(panel, panel, {
            start: "top 80%",
            toggleActions: "play none none none",
          });
        });
      }
    }, el);

    return () => ctx.revert();
  }, [horizontal]);

  return (
    <section
      ref={ref}
      id="how-it-works"
      className={
        horizontal
          ? "relative flex h-screen flex-col overflow-hidden bg-paper"
          : "bg-paper py-14"
      }
    >
      <div
        className={`wrap w-full ${
          horizontal ? "shrink-0 pt-20" : ""
        }`}
      >
        <div className="flex items-end justify-between gap-6">
          <h2 className="display text-[clamp(1.9rem,3.2vw,3.2rem)]">
            From one leaf to a clear reading.
          </h2>

          <p className="hidden max-w-xs text-sm text-muted md:block">
            Three quiet steps. No setup, no lab equipment.
          </p>
        </div>
      </div>

      <div
        className={
          horizontal
            ? "wf-track flex min-h-0 w-full flex-1"
            : "mt-12 space-y-20"
        }
      >
        {STEPS.map((step) => (
          <article
            key={step.n}
            className={`wf-panel ${
              horizontal
                ? "flex shrink-0 basis-full items-center"
                : ""
            }`}
          >
            <div className="wrap grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-4">
                <span className="wf-num display block text-[clamp(4rem,9vw,8.5rem)] text-accent/25">
                  {step.n}
                </span>

                <h3 className="display mt-2">
                  <span className="line-mask text-[clamp(2.6rem,5vw,4.8rem)]">
                    <span className="wf-title-inner line-inner">
                      {step.title}
                    </span>
                  </span>
                </h3>

                <p className="wf-desc mt-5 max-w-xs text-[1.05rem] leading-relaxed text-ink">
                  {step.text}
                </p>

                <p className="wf-desc mt-3 max-w-xs text-[0.95rem] leading-relaxed text-muted">
                  {step.sub}
                </p>
              </div>

              <div className="lg:col-span-8">
                <div className="wf-frame relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-sand lg:max-h-[58vh]">
                  <div className="wf-drift absolute inset-0 scale-[1.12]">
                    <img
                      src={step.img}
                      alt={step.alt}
                      width={step.w}
                      height={step.h}
                      className="wf-img h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {horizontal && (
        <div className="wrap w-full shrink-0 pb-8 pt-4">
          <div
            className="h-px w-full bg-ink/15"
            aria-hidden="true"
          >
            <div className="wf-progress h-full origin-left bg-accent" />
          </div>

          <ol className="mt-4 grid grid-cols-3">
            {STEPS.map((step) => (
              <li
                key={step.n}
                className="wf-tab mono-label text-ink!"
              >
                {step.n} / {step.title}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
