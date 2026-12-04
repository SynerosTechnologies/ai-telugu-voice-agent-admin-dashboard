import templeLogoUrl from "../assets/temple-logo.png";

interface TempleEmblemProps {
  className?: string;
  variant?: "dark" | "gold";
}

export function TempleEmblem({
  className = "h-9 w-9",
  variant = "dark",
}: TempleEmblemProps) {
  return (
    <img
      src={templeLogoUrl}
      alt=""
      width={1024}
      height={985}
      aria-hidden="true"
      className={`object-contain select-none ${
        variant === "gold"
          ? "drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
          : "drop-shadow-[0_1px_2px_rgba(35,31,27,0.12)]"
      } ${className}`}
    />
  );
}
