import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONES = [
  "bg-primary-soft text-success",
  "bg-gold-soft text-gold-foreground",
  "bg-info-soft text-info",
  "bg-danger-soft text-danger",
  "bg-secondary text-brand",
];

export function InitialsAvatar({ name, className }: { name: string; className?: string }) {
  const tone = TONES[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TONES.length];
  return (
    <div
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ring-card",
        tone,
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}
