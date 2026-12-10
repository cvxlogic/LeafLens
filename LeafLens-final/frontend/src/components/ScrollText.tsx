import { useLayoutEffect, useRef } from "react";
import { gsap, MQ } from "../lib/gsap";

type Props = {
  lines: string[]; // wrap a word in *asterisks* to emphasise it
  className?: string;
};

/** Large multi-line statement; each word fades/lifts into place as the block scrolls through. */
export default function ScrollText({ lines, className = "" }: Props) {
  const ref = useRef<HTMLHeadingElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia(el);

    mm.add(MQ.motion, () => {
      const words = el.querySelectorAll<HTMLElement>(".st-word");

      if (!words.length) return;

      gsap.fromTo(
        words,
        { opacity: 0.15 },
        {
          opacity: 1,
          duration: 0.8,
          ease: "power2.out",
          stagger: 0.09,
          scrollTrigger: {
            trigger: el,
            start: "top 80%",
            once: true,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <h2 ref={ref} className={`display ${className}`}>
      {lines.map((line, li) => {
        const words = line.split(" ");

        return (
          <span key={li} className="block">
            {words.map((word, wi) => {
              const closingAsterisk =
                word.startsWith("*") ? word.indexOf("*", 1) : -1;

              const emph = closingAsterisk > 1;
              const emphasizedText = emph
                ? word.slice(1, closingAsterisk)
                : word;
              const trailingText = emph
                ? word.slice(closingAsterisk + 1)
                : "";

              return (
                <span key={wi}>
                  <span className="st-word inline-block">
                    {emph ? (
                      <>
                        <span className="text-accent">
                          {emphasizedText}
                        </span>
                        {trailingText}
                      </>
                    ) : (
                      word
                    )}
                  </span>
                  {wi < words.length - 1 ? " " : null}
                </span>
              );
            })}
          </span>
        );
      })}
    </h2>
  );
}