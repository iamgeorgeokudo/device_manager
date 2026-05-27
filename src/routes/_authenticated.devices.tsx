import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pencil, Trash2, Plus, Search, Laptop, Smartphone, Tablet, Monitor, HardDrive } from "lucide-react";
import { deviceSchema, type Device, type User } from "@/lib/dm-store";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { StatusPill } from "@/components/dm/status-pill";
import { Confirm } from "@/components/dm/confirm";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/devices")({
  component: DevicesPage,
  head: () => ({ meta: [{ title: "Devices" }] }),
});

const PAGE = 8;
const typeIcon: Record<string, any> = { laptop: Laptop, phone: Smartphone, tablet: Tablet, monitor: Monitor, desktop: HardDrive, other: HardDrive };

function DevicesPage() {
  const { user, can } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Device | null>(null);
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);

  const refresh = async () => {
    const [d, u] = await Promise.all([api.devices.list(), api.users.list()]);
    setDevices(d); setUsers(u);
  };
  useEffect(() => { void refresh(); }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return devices.filter(d =>
      (statusF === "all" || d.status === statusF) &&
      (d.name.toLowerCase().includes(s) || d.tag.toLowerCase().includes(s) || d.serial.toLowerCase().includes(s) || d.brand.toLowerCase().includes(s))
    );
  }, [devices, q, statusF]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const view = filtered.slice((page - 1) * PAGE, page * PAGE);

  const remove = async (d: Device) => {
    await api.devices.remove(d.id);
    await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: "Deleted device", target: d.tag });
    toast.success("Device deleted");
    await refresh();
  };

  const assign = async (d: Device, userId: string) => {
    await api.devices.assign(d.id, userId || null);
    await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: userId ? "Assigned device" : "Unassigned device", target: d.tag });
    toast.success("Updated assignment");
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4 justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Devices</h1>
          <p className="text-muted-foreground">Manage your company's hardware inventory.</p>
        </div>
        {can("devices:manage") && (
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}>
            <DialogTrigger asChild>
              <Button onClick={() => setEditing(null)}><Plus className="h-4 w-4" /> Add device</Button>
            </DialogTrigger>
            <DeviceForm device={editing} onClose={() => { setOpen(false); setEditing(null); void refresh(); }} />
          </Dialog>
        )}
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by name, tag, serial…" className="pl-9" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
          </div>
          <Select value={statusF} onValueChange={(v) => { setStatusF(v); setPage(1); }}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="assigned">Assigned</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
              <SelectItem value="retired">Retired</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Device</TableHead>
              <TableHead className="hidden md:table-cell">Tag</TableHead>
              <TableHead className="hidden lg:table-cell">Serial</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Assigned to</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {view.map(d => {
              const Icon = typeIcon[d.type] ?? Laptop;
              const assignee = users.find(u => u.id === d.assignedTo);
              return (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {d.image ? (
                        <img src={d.image} alt={d.name} className="h-10 w-10 rounded-md object-cover border border-border" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
                      )}
                      <div>
                        <p className="font-medium">{d.name}</p>
                        <p className="text-xs text-muted-foreground">{d.brand} {d.model}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell font-mono text-xs">{d.tag}</TableCell>
                  <TableCell className="hidden lg:table-cell font-mono text-xs">{d.serial}</TableCell>
                  <TableCell><StatusPill value={d.status} /></TableCell>
                  <TableCell>
                    {can("devices:assign") ? (
                      <Select value={d.assignedTo ?? "none"} onValueChange={(v) => assign(d, v === "none" ? "" : v)}>
                        <SelectTrigger className="h-8 w-[160px] text-xs"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— Unassigned —</SelectItem>
                          {users.filter(u => u.role === "user").map(u => (
                            <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : <span className="text-sm text-muted-foreground">{assignee?.fullName ?? "—"}</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {can("devices:manage") && (
                        <Button size="icon" variant="ghost" onClick={() => { setEditing(d); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                      )}
                      {can("devices:delete") && (
                        <Confirm
                          title="Delete device?"
                          description={`This will permanently remove ${d.name} (${d.tag}).`}
                          confirmText="Delete"
                          destructive
                          onConfirm={() => remove(d)}
                          trigger={<Button size="icon" variant="ghost" className="text-destructive"><Trash2 className="h-4 w-4" /></Button>}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {view.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No devices found.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
        <Pager page={page} pages={pages} setPage={setPage} total={filtered.length} />
      </Card>
    </div>
  );
}

function Pager({ page, pages, setPage, total }: { page: number; pages: number; setPage: (n: number) => void; total: number }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-border text-sm">
      <span className="text-muted-foreground">{total} item{total !== 1 ? "s" : ""}</span>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
        <span className="text-muted-foreground">Page {page} of {pages}</span>
        <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}

function DeviceForm({ device, onClose }: { device: Device | null; onClose: () => void }) {
  const { user } = useAuth();
  const [form, setForm] = useState<Partial<Device>>(device ?? {
    tag: "", name: "", type: "laptop", brand: "", model: "", serial: "",
    purchaseDate: new Date().toISOString().slice(0, 10), status: "available",
  });
  const [image, setImage] = useState<string | undefined | null>(device?.image);

  const onFile = (f: File) => {
    const r = new FileReader();
    r.onload = () => setImage(r.result as string);
    r.readAsDataURL(f);
  };

  const commit = async () => {
    const parsed = deviceSchema.safeParse(form);
    if (!parsed.success) { toast.error("Please fill in all required fields"); return; }
    if (device) {
      await api.devices.update(device.id, { ...form, image } as Partial<Device>);
      await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: "Updated device", target: form.tag });
      toast.success("Device updated");
    } else {
      const created = await api.devices.create({ ...(form as any), assignedTo: null, image });
      await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: "Created device", target: created.tag });
      toast.success("Device created");
    }
    onClose();
  };

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>{device ? "Edit device" : "Add device"}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tag"><Input value={form.tag ?? ""} onChange={e => setForm({ ...form, tag: e.target.value })} /></Field>
        <Field label="Name"><Input value={form.name ?? ""} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Type">
          <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as Device["type"] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["laptop","phone","tablet","desktop","monitor","other"].map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Status">
          <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Device["status"] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["available","assigned","maintenance","retired"].map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Brand"><Input value={form.brand ?? ""} onChange={e => setForm({ ...form, brand: e.target.value })} /></Field>
        <Field label="Model"><Input value={form.model ?? ""} onChange={e => setForm({ ...form, model: e.target.value })} /></Field>
        <Field label="Serial"><Input value={form.serial ?? ""} onChange={e => setForm({ ...form, serial: e.target.value })} /></Field>
        <Field label="Purchase date"><Input type="date" value={form.purchaseDate ?? ""} onChange={e => setForm({ ...form, purchaseDate: e.target.value })} /></Field>
        <Field label="Image" className="sm:col-span-2">
          <div className="flex items-center gap-3">
            {image && <img src={image} alt="" className="h-16 w-16 rounded-md object-cover border border-border" />}
            <Input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
          </div>
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Confirm
          title={device ? "Save changes?" : "Create device?"}
          description="Please confirm to commit this change."
          confirmText={device ? "Save" : "Create"}
          onConfirm={commit}
          trigger={<Button>{device ? "Save changes" : "Create device"}</Button>}
        />
      </DialogFooter>
    </DialogContent>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}