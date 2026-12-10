
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";

import { gsap, MQ } from "../lib/gsap";
import { ANALYZE_HREF } from "../lib/routes";

import Logo from "./Logo";
import MagneticButton from "./MagneticButton";

const LINKS = [
  { label: "How It Works", href: "#how-it-works" },
  { label: "Technology", href: "#technology" },
  { label: "About", href: "#about" },
  { label: "Analyze Leaf", href: ANALYZE_HREF },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const ref = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  // Navbar background on scroll.
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    onScroll();

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Mobile menu: body scroll lock and Escape handling.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Close mobile menu when desktop breakpoint is reached.
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");

    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpen(false);
      }
    };

    media.addEventListener("change", onChange);

    return () => {
      media.removeEventListener("change", onChange);
    };
  }, []);

  // Navbar entrance animation.
  useLayoutEffect(() => {
    const el = ref.current;

    if (!el) return;

    const mm = gsap.matchMedia(el);

    mm.add(MQ.motion, () => {
      const select = gsap.utils.selector(el);

      const timeline = gsap.timeline({
        delay: 0.35,
        defaults: {
          ease: "power3.out",
        },
      });

      timeline
        .from(select(".nav-brand"), {
          y: -16,
          opacity: 0,
          duration: 0.9,
        })
        .from(
          select(".nav-item"),
          {
            y: -12,
            opacity: 0,
            duration: 0.7,
            stagger: 0.07,
          },
          "-=0.5",
        );

      return () => timeline.kill();
    });

    return () => mm.revert();
  }, []);

  const closeMenu = () => {
    setOpen(false);
  };

  return (
    <header
      ref={ref}
      className={`
        fixed inset-x-0 top-0 z-50
        border-b
        transition-[background-color,border-color,backdrop-filter]
        duration-500
        ${
          scrolled || open
            ? "border-line bg-[rgba(245,243,238,0.94)] backdrop-blur-md"
            : "border-transparent bg-[rgba(245,243,238,0.45)]"
        }
      `}
    >
      <div className="wrap flex h-[72px] items-center justify-between">

        {/* Brand */}
        <a
          href="#top"
          aria-label="LeafLens — home"
          className="nav-brand"
          onClick={closeMenu}
        >
          <Logo />
        </a>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 lg:flex xl:gap-7"
        >
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="
                nav-item
                whitespace-nowrap
                text-[0.92rem]
                text-ink/75
                transition-colors
                duration-300
                hover:text-ink
              "
            >
              {link.label}
            </a>
          ))}

          {/* Single highlighted CTA */}
          <span className="nav-item">
            <MagneticButton
              href="/login"
              size="sm"
              strength={0.22}
              arrow
            >
              Get Started
            </MagneticButton>
          </span>
        </nav>

        {/* Mobile / Tablet menu button */}
        <button
          ref={menuButtonRef}
          type="button"
          className="
            nav-item
            -mr-2
            flex
            h-11
            w-11
            items-center
            justify-center
            lg:hidden
          "
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((current) => !current)}
        >
          <span
            className="relative block h-3 w-6"
            aria-hidden="true"
          >
            <span
              className={`
                absolute left-0 h-px w-6 bg-ink
                transition-all duration-300
                ${open ? "top-1.5 rotate-45" : "top-0"}
              `}
            />

            <span
              className={`
                absolute left-0 h-px w-6 bg-ink
                transition-all duration-300
                ${open ? "top-1.5 -rotate-45" : "top-3"}
              `}
            />
          </span>
        </button>
      </div>

      {/* Mobile / Tablet navigation */}
      <div
        id="mobile-menu"
        aria-hidden={!open}
        inert={!open}
        className={`
          fixed inset-x-0 top-[72px]
          h-[calc(100dvh-72px)]
          overflow-y-auto
          bg-paper
          px-6 pb-10 pt-8
          transition-all duration-500
          lg:hidden
          ${
            open
              ? "visible translate-y-0 opacity-100"
              : "invisible -translate-y-2 opacity-0"
          }
        `}
      >
        <nav
          aria-label="Mobile navigation"
          className="flex min-h-full flex-col justify-between"
        >
          <ul className="space-y-1">
            {LINKS.map((link, index) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={closeMenu}
                  className="
                    nav-item
                    flex
                    items-baseline
                    gap-4
                    border-b
                    border-line
                    py-5
                    text-4xl
                  "
                >
                  <span className="mono-label">
                    0{index + 1}
                  </span>

                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          {/* Single mobile CTA */}
          <div className="mt-12">
            <Link
              to="/login"
              onClick={closeMenu}
              className="
                flex
                min-h-12
                w-full
                items-center
                justify-center
                rounded-full
                bg-[#4f46e5]
                px-6 py-3
                text-sm
                font-semibold
                text-white
                transition-all
                duration-300
                hover:bg-[#4338ca]
              "
            >
              Get Started
              <span className="ml-2" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
