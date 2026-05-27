import { cn } from "@/lib/utils";

const map: Record<string, string> = {
  available: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  assigned: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  maintenance: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  retired: "bg-zinc-200 text-zinc-700 dark:bg-zinc-500/15 dark:text-zinc-300",
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-blue-100 text-blue-700",
  resolved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
  superadmin: "bg-primary/15 text-primary",
  admin: "bg-orange-100 text-orange-700",
  user: "bg-zinc-100 text-zinc-700",
};

export function StatusPill({ value }: { value: string }) {
  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
      map[value] ?? "bg-muted text-muted-foreground"
    )}>
      {value}
    </span>
  );
}