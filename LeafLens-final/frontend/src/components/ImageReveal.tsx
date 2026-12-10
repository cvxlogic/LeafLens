import { useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap, MQ } from "../lib/gsap";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  imgClassName?: string;
  parallax?: number; // percent travel of the inner layer
  from?: "bottom" | "left" | "right";
  children?: ReactNode; // overlays that share the reveal
};

const CLIPS = {
  bottom: "inset(100% 0% 0% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
};

/** Image that clip-reveals on scroll, settles from a slight zoom, and drifts with scroll. */
export default function ImageReveal({
  src,
  alt,
  width,
  height,
  className = "",
  imgClassName = "",
  parallax = 7,
  from = "bottom",
  children,
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia(el);

    mm.add(MQ.motion, () => {
      const img = el.querySelector<HTMLElement>(".ir-img");
      const parallaxLayer = el.querySelector<HTMLElement>(".ir-par");

      gsap.fromTo(
        el,
        { clipPath: CLIPS[from] },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 1.5,
          ease: "power4.inOut",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        },
      );

      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.25 },
          {
            scale: 1,
            duration: 1.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          },
        );
      }

      if (parallax && parallaxLayer) {
        gsap.fromTo(
          parallaxLayer,
          { yPercent: -parallax },
          {
            yPercent: parallax,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }
    });

    return () => mm.revert();
  }, [from, parallax]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <div className="ir-par absolute inset-0 scale-[1.16]">
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          className={`ir-img h-full w-full object-cover ${imgClassName}`}
          loading="lazy"
          decoding="async"
        />
      </div>

      {children}
    </div>
  );
}