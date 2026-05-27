import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Device, type Requisition, type User } from "@/lib/dm-store";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { StatusPill } from "@/components/dm/status-pill";
import { Confirm } from "@/components/dm/confirm";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/requisitions")({
  component: ReqsPage,
  head: () => ({ meta: [{ title: "Requisitions" }] }),
});

const PAGE = 10;

function ReqsPage() {
  const { user, can } = useAuth();
  const [reqs, setReqs] = useState<Requisition[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  const refresh = async () => {
    const [r, d, u] = await Promise.all([api.reqs.list(), api.devices.list(), api.users.list()]);
    setReqs(r); setDevices(d); setUsers(u);
  };
  useEffect(() => { void refresh(); }, []);

  const scoped = useMemo(() => {
    const base = can("reqs:manage") ? reqs : reqs.filter(r => r.userId === user?.id);
    return base.filter(r => filter === "all" || r.status === filter);
  }, [reqs, can, user, filter]);

  const pages = Math.max(1, Math.ceil(scoped.length / PAGE));
  const view = scoped.slice((page - 1) * PAGE, page * PAGE);

  const setStatus = async (r: Requisition, status: Requisition["status"]) => {
    await api.reqs.setStatus(r.id, status);
    await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: `Requisition ${status}`, target: r.id });
    toast.success(`Marked as ${status}`);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Requisitions</h1>
        <p className="text-muted-foreground">{can("reqs:manage") ? "Review and resolve employee device requests." : "Track your submitted requests."}</p>
      </div>

      <Card className="p-4">
        <Select value={filter} onValueChange={(v) => { setFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Device</TableHead>
              {can("reqs:manage") && <TableHead>From</TableHead>}
              <TableHead className="hidden md:table-cell">Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">When</TableHead>
              {can("reqs:manage") && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {view.map(r => {
              const dev = devices.find(d => d.id === r.deviceId);
              const usr = users.find(u => u.id === r.userId);
              return (
                <TableRow key={r.id}>
                  <TableCell><span className="font-medium capitalize">{r.type}</span></TableCell>
                  <TableCell>
                    <p className="font-medium">{dev?.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground font-mono">{dev?.tag}</p>
                  </TableCell>
                  {can("reqs:manage") && <TableCell className="text-sm">{usr?.fullName}</TableCell>}
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground max-w-xs truncate">{r.message}</TableCell>
                  <TableCell><StatusPill value={r.status} /></TableCell>
                  <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">{formatDistanceToNow(new Date(r.createdAt))} ago</TableCell>
                  {can("reqs:manage") && (
                    <TableCell className="text-right">
                      {r.status === "pending" ? (
                        <div className="flex justify-end gap-1">
                          <Confirm title="Approve request?" onConfirm={() => setStatus(r, "approved")}
                            trigger={<Button size="sm" variant="outline">Approve</Button>} />
                          <Confirm title="Reject request?" destructive confirmText="Reject" onConfirm={() => setStatus(r, "rejected")}
                            trigger={<Button size="sm" variant="ghost" className="text-destructive">Reject</Button>} />
                        </div>
                      ) : r.status === "approved" ? (
                        <Confirm title="Mark as resolved?" onConfirm={() => setStatus(r, "resolved")}
                          trigger={<Button size="sm" variant="outline">Resolve</Button>} />
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
            {view.length === 0 && <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">No requisitions.</TableCell></TableRow>}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between px-4 py-3 border-t border-border text-sm">
          <span className="text-muted-foreground">{scoped.length} item{scoped.length !== 1 ? "s" : ""}</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="text-muted-foreground">Page {page} of {pages}</span>
            <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}