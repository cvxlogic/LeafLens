import Logo from "./Logo";
import { ANALYZE_HREF } from "../lib/routes";

const NAV = [
  { label: "How It Works", href: "#how-it-works" },
  { label: "Technology", href: "#technology" },
  { label: "About", href: "#about" },
  { label: "Analyze Leaf", href: ANALYZE_HREF },
];

export default function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="wrap grid gap-12 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />

          <p className="mt-5 max-w-sm text-[0.95rem] leading-relaxed text-muted">
            A personal place to organise plant photos, care notes and scan
            history while your disease detection model is being prepared.
          </p>
        </div>

        <nav aria-label="Footer" className="md:col-span-3 md:col-start-7">
          <p className="mono-label mb-4">Navigate</p>

          <ul className="space-y-2.5">
            {NAV.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="text-[0.95rem] text-ink/80 transition-colors hover:text-accent focus-visible:text-accent"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <p className="mono-label mb-4">Technology</p>

          <ul className="space-y-2.5 text-[0.95rem] text-ink/80">
            <li>Garden journal</li>
            <li>Plant photo history</li>
            <li>Care guidance</li>
          </ul>
        </div>
      </div>

      <div className="wrap flex flex-col gap-2 border-t border-line py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="mono-label">© 2026 LeafLens</p>

        <p className="text-xs text-muted">
          A visual aid — not a substitute for expert agronomic diagnosis.
        </p>
      </div>
    </footer>
  );
}
