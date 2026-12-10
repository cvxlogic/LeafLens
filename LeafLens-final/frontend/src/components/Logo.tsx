import logoMark from "../assets/images/logo-mark.jpg";

type LogoProps = {
  className?: string;
  withWordmark?: boolean;
};

/** Brand emblem (your image) shown as a small rounded tile. */
export function LogoMark({
  className = "h-10 w-10",
}: {
  className?: string;
}) {
  return (
    <img
      src={logoMark}
      alt=""
      width={256}
      height={256}
      className={`${className} rounded-xl object-cover ring-1 ring-black/10`}
    />
  );
}

export default function Logo({
  className = "",
  withWordmark = true,
}: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 text-ink ${className}`}>
      <LogoMark />

      {withWordmark && (
        <span className="font-display text-[1.3rem] font-medium tracking-[-0.03em]">
          LeafLens
        </span>
      )}
    </span>
  );
}