import { useThemeId } from "../lib/theme";

/** Logo do app: estetoscópio em "L". A cor acompanha o tema (rosa ou turquesa). */
export function LogoMark({ size = 56 }: { size?: number }) {
  const hue = useThemeId().endsWith("teal") ? "teal" : "rose";
  return (
    <img src={`/brand/logo-${hue}.png`} width={size} height={size} alt="LuVitta" draggable={false}
      className="shrink-0 select-none rounded-[22%] shadow-lg shadow-black/15" />
  );
}

export function Wordmark({ className = "text-5xl" }: { className?: string }) {
  return (
    <span className={`font-display font-bold leading-none tracking-tight text-ink ${className}`}>
      Lu<span className="text-accent-ink">Vitta</span>
    </span>
  );
}
