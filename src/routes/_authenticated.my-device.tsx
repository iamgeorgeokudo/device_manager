import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type Device, type ReqType } from "@/lib/dm-store";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { StatusPill } from "@/components/dm/status-pill";
import { Confirm } from "@/components/dm/confirm";
import { Laptop, Smartphone, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/my-device")({
  component: MyDevicePage,
  head: () => ({ meta: [{ title: "My Devices" }] }),
});

function MyDevicePage() {
  const { user } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  useEffect(() => {
    void api.devices.list().then(list => setDevices(list.filter(d => d.assignedTo === user?.id)));
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">My devices</h1>
        <p className="text-muted-foreground">Equipment assigned to you. Report any issue right from here.</p>
      </div>
      {devices.length === 0 ? (
        <Card className="p-12 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-medium">No devices assigned yet.</p>
          <p className="text-sm text-muted-foreground">Contact your admin to get equipment provisioned.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {devices.map(d => <DeviceCard key={d.id} device={d} />)}
        </div>
      )}
    </div>
  );
}

function DeviceCard({ device }: { device: Device }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ReqType>("repair");
  const [msg, setMsg] = useState("");

  const submit = async () => {
    if (msg.trim().length < 4) { toast.error("Please describe the issue"); return; }
    await api.reqs.create({ deviceId: device.id, userId: user!.id, type, message: msg.trim() });
    await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: `Filed ${type} requisition`, target: device.tag });
    toast.success("Requisition submitted");
    setOpen(false);
    setMsg("");
  };

  return (
    <Card className="overflow-hidden">
      {device.image ? (
        <img src={device.image} alt={device.name} className="h-44 w-full object-cover" />
      ) : (
        <div className="h-44 bg-muted flex items-center justify-center border-b border-border">
          {device.type === "phone" ? <Smartphone className="h-14 w-14 text-primary/70" /> : <Laptop className="h-14 w-14 text-primary/70" />}
        </div>
      )}
      <div className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-lg">{device.name}</h3>
            <p className="text-sm text-muted-foreground">{device.brand} {device.model}</p>
          </div>
          <StatusPill value={device.status} />
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm border-t border-border pt-3">
          <div><dt className="text-xs text-muted-foreground">Tag</dt><dd className="font-mono">{device.tag}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Serial</dt><dd className="font-mono text-xs">{device.serial}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Type</dt><dd className="capitalize">{device.type}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Issued</dt><dd>{device.purchaseDate}</dd></div>
        </dl>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="w-full" variant="outline">Report an issue</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Report for {device.name}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as ReqType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["lost","damaged","repair","replacement","return"].map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Describe what happened</Label>
                <Textarea rows={4} value={msg} onChange={e => setMsg(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Confirm title="Submit requisition?" description="Your admin will be notified." onConfirm={submit}
                trigger={<Button>Submit</Button>} />
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Card>
  );
}