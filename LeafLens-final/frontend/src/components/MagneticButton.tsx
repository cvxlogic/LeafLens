import { useEffect, useRef, type ReactNode } from "react";
import { gsap, MQ } from "../lib/gsap";

type Props = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  size?: "md" | "sm";
  arrow?: boolean;
  strength?: number;
  className?: string;
};

/** Pill button with subtle magnetic pull. The wrapper moves; the inner control scales on hover. */
export default function MagneticButton({
  children,
  href,
  onClick,
  variant = "primary",
  size = "md",
  arrow = false,
  strength = 0.22,
  className = "",
}: Props) {
  const wrapRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add(`${MQ.fine} and ${MQ.motion}`, () => {
      const xTo = gsap.quickTo(el, "x", {
        duration: 0.6,
        ease: "power3.out",
      });

      const yTo = gsap.quickTo(el, "y", {
        duration: 0.6,
        ease: "power3.out",
      });

      const move = (e: PointerEvent) => {
        const rect = el.getBoundingClientRect();

        const offsetX = e.clientX - rect.left - rect.width / 2;
        const offsetY = e.clientY - rect.top - rect.height / 2;

        xTo(offsetX * strength);
        yTo(offsetY * strength);
      };

      const leave = () => {
        xTo(0);
        yTo(0);
      };

      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);

      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);

        gsap.killTweensOf(el);
        gsap.set(el, { x: 0, y: 0 });
      };
    });

    return () => mm.revert();
  }, [strength]);

  const cls = `btn btn-${variant} ${size === "sm" ? "btn-sm" : ""}`;

  const inner = (
    <>
      {children}
      {arrow && (
        <span className="btn-arrow" aria-hidden="true">
          →
        </span>
      )}
    </>
  );

  return (
    <span ref={wrapRef} className={`inline-block ${className}`}>
      {href ? (
        <a href={href} onClick={onClick} className={cls}>
          {inner}
        </a>
      ) : (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      )}
    </span>
  );
}