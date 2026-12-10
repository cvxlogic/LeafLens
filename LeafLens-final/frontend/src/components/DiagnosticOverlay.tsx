export type Region = { left: number; top: number; width: number; height: number }; // percentages

type Chip = { label: string; value?: string; className: string };

type Props = {
  region: Region;
  regionLabel?: string;
  chips?: Chip[];
  className?: string;
};

const corner = "absolute h-3.5 w-3.5 border-white";

/** Minimal instrument overlay: a corner-bracket frame on a region plus optional floating readouts. */
export default function DiagnosticOverlay({ region, regionLabel = "DISEASE REGION", chips = [], className = "" }: Props) {
  return (
    <div className={`pointer-events-none absolute inset-0 ${className}`}>
      <div
        data-depth="30"
        className="diag-frame absolute"
        style={{ left: `${region.left}%`, top: `${region.top}%`, width: `${region.width}%`, height: `${region.height}%` }}
      >
        <span className={`${corner} left-0 top-0 border-l-[1.5px] border-t-[1.5px]`} />
        <span className={`${corner} right-0 top-0 border-r-[1.5px] border-t-[1.5px]`} />
        <span className={`${corner} bottom-0 left-0 border-b-[1.5px] border-l-[1.5px]`} />
        <span className={`${corner} bottom-0 right-0 border-b-[1.5px] border-r-[1.5px]`} />
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-white" />
        <span className="mono-label absolute -top-7 left-0 whitespace-nowrap rounded-sm bg-white/90 px-2 py-1 text-[0.6rem]! text-accent! backdrop-blur-sm">
          {regionLabel}
        </span>
      </div>

      {chips.map((c) => (
        <div
          key={c.label}
          data-depth="46"
          className={`diag-meta absolute rounded-md border border-line bg-white/90 px-3 py-2 backdrop-blur-sm ${c.className}`}
        >
          <div className="mono-label text-[0.58rem]!">{c.label}</div>
          {c.value && <div className="mt-1 font-mono text-xs text-ink">{c.value}</div>}
        </div>
      ))}
    </div>
  );
}
