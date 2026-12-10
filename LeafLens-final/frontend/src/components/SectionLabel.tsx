type Props = { index: string; label: string; className?: string };

/** Small instrument-style label: [ 02 ] ——— STATEMENT */
export default function SectionLabel({ index, label, className = "" }: Props) {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <span className="mono-label text-accent!">{index}</span>
      <span className="h-px w-10 bg-ink/20" aria-hidden="true" />
      <span className="mono-label">{label}</span>
    </div>
  );
}
