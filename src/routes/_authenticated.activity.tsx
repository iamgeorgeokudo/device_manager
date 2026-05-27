import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { type Activity } from "@/lib/dm-store";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDistanceToNow } from "date-fns";
import { Activity as ActivityIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/activity")({
  component: ActivityPage,
  head: () => ({ meta: [{ title: "Activity" }] }),
});

function ActivityPage() {
  const { can } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState<Activity[]>([]);
  useEffect(() => { if (!can("activity:view")) nav({ to: "/dashboard", replace: true }); }, [can, nav]);
  useEffect(() => { void api.activity.list().then(setItems); }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Activity log</h1>
        <p className="text-muted-foreground">Audit trail of every action across the workspace.</p>
      </div>
      <Card className="divide-y divide-border">
        {items.length === 0 && <p className="p-8 text-center text-muted-foreground">No activity yet.</p>}
        {items.map(a => (
          <div key={a.id} className="flex items-start gap-3 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary"><ActivityIcon className="h-4 w-4" /></div>
            <div className="flex-1 min-w-0">
              <p className="text-sm"><span className="font-semibold">{a.actorName}</span> {a.action.toLowerCase()}{a.target ? <> <span className="font-mono text-xs text-muted-foreground">[{a.target}]</span></> : null}</p>
              <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(a.at))} ago</p>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}