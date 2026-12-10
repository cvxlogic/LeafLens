import { useLayoutEffect, useRef, useState } from "react";
import { gsap, MQ } from "../../lib/gsap";
import detectImg from "../../assets/images/step-analyze.jpg";
import realImg from "../../assets/images/step-capture.jpg";
import patternImg from "../../assets/images/analysis-leaf.jpg";
import insightImg from "../../assets/images/step-understand.jpg";

const ITEMS = [
  {
    n: "01",
    title: "A clear photo record",
    text: "Save a leaf photo with each scan so you can revisit it later.",
    src: detectImg,
    alt: "A leaf circled by a glass ring, with magnified insets of its lesions beside it.",
    pos: "40% 50%",
  },
  {
    n: "02",
    title: "Your own garden",
    text: "Link scans to plants in your garden and browse each plant’s saved history.",
    src: realImg,
    alt: "A leaf photographed outdoors in natural sunlight, with a magnified view of its lesion.",
    pos: "50% 50%",
  },
  {
    n: "03",
    title: "Plant notes and care",
    text: "Find basic plant information and care guidance while you build a history for each plant.",
    src: patternImg,
    alt: "A leaf with dark spots and yellowing spreading from its tip across the blade.",
    pos: "50% 40%",
  },
  {
    n: "04",
    title: "Leaf predictions",
    text: "Review the model’s prediction alongside each saved leaf photo.",
    src: insightImg,
    alt: "A leaf with a magnified view of its lesion, representing a clear result.",
    pos: "35% 50%",
  },
];

export default function WhyLeafLens() {
  const ref = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia(el);

    mm.add(MQ.motion, () => {
      const list = el.querySelector<HTMLElement>(".why-list");
      const panel = el.querySelector<HTMLElement>(".why-panel");

      const rows = el.querySelectorAll<HTMLElement>(".why-row");
      const lines = el.querySelectorAll<HTMLElement>(".why-line");

      if (list) {
        const listTrigger = {
          trigger: list,
          start: "top 80%",
          once: true,
        };

        if (rows.length) {
          gsap.from(rows, {
            y: 40,
            opacity: 0,
            duration: 1,
            stagger: 0.12,
            ease: "power3.out",
            scrollTrigger: listTrigger,
          });
        }

        if (lines.length) {
          gsap.from(lines, {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 1.3,
            stagger: 0.12,
            ease: "power3.inOut",
            scrollTrigger: listTrigger,
          });
        }
      }

      if (panel) {
        gsap.from(panel, {
          clipPath: "inset(0% 0% 0% 100%)",
          duration: 1.5,
          ease: "power4.inOut",
          scrollTrigger: {
            trigger: panel,
            start: "top 85%",
            once: true,
          },
        });
      }
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={ref}
      id="about"
      className="bg-paper pb-24 pt-10 md:pb-40"
    >
      <div className="wrap">
        <h2 className="display max-w-3xl text-[clamp(2.3rem,5.6vw,5.2rem)]">
          Made to look the way a specialist looks.
        </h2>

        <div className="mt-14 grid gap-16 lg:mt-24 lg:grid-cols-12">
          <ul className="why-list lg:col-span-6">
            {ITEMS.map((it, i) => {
              const on = i === active;

              return (
                <li key={it.n} className="why-row">
                  <div className="why-line h-px w-full bg-ink/15" />

                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    aria-pressed={on}
                    className="w-full py-6 text-left lg:py-9"
                  >
                    <span className="flex items-baseline gap-5 lg:gap-8">
                      <span
                        className={`mono-label transition-colors duration-500 ${
                          on ? "text-accent!" : ""
                        }`}
                      >
                        {it.n}
                      </span>

                      <span
                        className={`display text-[clamp(2rem,3.9vw,3.8rem)] transition-all duration-500 ${
                          on
                            ? "text-ink lg:translate-x-2"
                            : "text-ink lg:text-ink/30"
                        }`}
                      >
                        {it.title}
                      </span>
                    </span>

                    <span
                      className={`grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-500 ease-out ${
                        on
                          ? "lg:grid-rows-[1fr] lg:opacity-100"
                          : "lg:grid-rows-[0fr] lg:opacity-0"
                      }`}
                    >
                      <span className="overflow-hidden">
                        <span className="mt-4 block max-w-md pl-[2.6rem] text-[1rem] leading-relaxed text-muted lg:pl-[3.4rem]">
                          {it.text}
                        </span>

                        <span className="mt-5 block lg:hidden">
                          <img
                            src={it.src}
                            alt={it.alt}
                            className="aspect-[16/10] w-full rounded-sm object-cover"
                            style={{ objectPosition: it.pos }}
                            loading="lazy"
                          />
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}

            <li>
              <div className="why-line h-px w-full bg-ink/15" />
            </li>
          </ul>

          <div className="hidden lg:col-span-6 lg:block">
            <div className="sticky top-32">
              <div className="why-panel relative aspect-[3/2] w-full overflow-hidden rounded-sm bg-sand">
                {ITEMS.map((it, i) => (
                  <img
                    key={it.n}
                    src={it.src}
                    alt={i === active ? it.alt : ""}
                    aria-hidden={i !== active}
                    className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[900ms] ease-out ${
                      i === active
                        ? "scale-100 opacity-100"
                        : "scale-110 opacity-0"
                    }`}
                    style={{ objectPosition: it.pos }}
                    loading="lazy"
                  />
                ))}

                <span className="mono-label absolute bottom-4 left-4 rounded-sm bg-white/90 px-2.5 py-1.5 text-[0.6rem]!">
                  {ITEMS[active].n} / {ITEMS[active].title}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
