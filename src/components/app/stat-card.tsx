import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils";

type Tone = "primary" | "gold" | "info" | "danger" | "brand";

const TONE: Record<Tone, { icon: string; bar: string }> = {
  primary: { icon: "bg-primary-soft text-success", bar: "bg-primary" },
  gold: { icon: "bg-gold-soft text-warning", bar: "bg-gold" },
  info: { icon: "bg-info-soft text-info", bar: "bg-info" },
  danger: { icon: "bg-danger-soft text-danger", bar: "bg-danger" },
  brand: { icon: "bg-secondary text-brand", bar: "bg-brand" },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  hint,
  trend,
  delay = 0,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: Tone;
  hint?: string;
  trend?: { value: number; label: string };
  delay?: number;
}) {
  const t = TONE[tone];
  return (
    <div
      className="surface surface-lift animate-rise relative overflow-hidden p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={cn("absolute inset-x-0 top-0 h-1 opacity-80", t.bar)} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
        </div>
        <div className={cn("flex size-11 items-center justify-center rounded-full", t.icon)}>
          <Icon className="size-5" />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs">
        {trend && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
              trend.value >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
            )}
          >
            {trend.value >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {trend.value >= 0 ? "+" : ""}
            {trend.value}%
          </span>
        )}
        <span className="text-muted-foreground">{trend ? trend.label : hint}</span>
      </div>
    </div>
  );
}
