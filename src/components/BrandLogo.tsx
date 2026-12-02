import React from "react";
import { ShieldCheck } from "lucide-react";

export function BrandLogo({
  size = "md",
  subtitle = false,
}: {
  size?: "sm" | "md" | "lg";
  subtitle?: boolean;
}) {
  const iconBox =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
      ? "h-12 w-12 rounded-2xl"
      : "h-10 w-10 rounded-xl";

  const iconSize = size === "sm" ? 18 : size === "lg" ? 26 : 22;
  const titleSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconBox} bg-gradient-to-br from-cyan-400 via-cyan-500 to-emerald-500 p-[1px] shadow-lg shadow-cyan-500/20`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[inherit] bg-slate-950/90">
          <ShieldCheck size={iconSize} className="text-cyan-400" />
        </div>
      </div>
      <div className="leading-tight">
        <div className={`font-bold tracking-tight text-white ${titleSize}`}>
          Siber<span className="text-cyan-400">Kaşif</span>
        </div>
        {subtitle && (
          <div className="text-[11px] font-medium text-slate-400">
            Tehditleri Keşfet, Güvenliği Öğren
          </div>
        )}
      </div>
    </div>
  );
}
