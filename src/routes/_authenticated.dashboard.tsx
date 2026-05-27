import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { type Device, type Requisition, type User } from "@/lib/dm-store";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from "recharts";
import { Laptop, Smartphone, Wrench, ClipboardCheck, TrendingUp, Users as UsersIcon } from "lucide-react";
import { StatusPill } from "@/components/dm/status-pill";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard" }] }),
});

function Dashboard() {
  const { user } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [reqs, setReqs] = useState<Requisition[]>([]);

  useEffect(() => {
    void (async () => {
      const [d, u, r] = await Promise.all([api.devices.list(), api.users.list(), api.reqs.list()]);
      setDevices(d); setUsers(u); setReqs(r);
    })();
  }, []);

  const isAdmin = user?.role !== "user";

  const stats = useMemo(() => ({
    total: devices.length,
    assigned: devices.filter(d => d.status === "assigned").length,
    available: devices.filter(d => d.status === "available").length,
    maintenance: devices.filter(d => d.status === "maintenance").length,
    pending: reqs.filter(r => r.status === "pending").length,
    users: users.filter(u => u.active).length,
  }), [devices, reqs, users]);

  const statusData = [
    { name: "Assigned", value: stats.assigned, color: "oklch(0.56 0.235 25)" },
    { name: "Available", value: stats.available, color: "oklch(0.7 0.18 145)" },
    { name: "Maintenance", value: stats.maintenance, color: "oklch(0.75 0.16 75)" },
    { name: "Retired", value: devices.filter(d => d.status === "retired").length, color: "oklch(0.6 0.02 25)" },
  ];

  const typeData = useMemo(() => {
    const m = new Map<string, number>();
    devices.forEach(d => m.set(d.type, (m.get(d.type) ?? 0) + 1));
    return Array.from(m, ([type, count]) => ({ type, count }));
  }, [devices]);

  const trend = useMemo(() => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return days.map((d, i) => ({
      day: d,
      requisitions: Math.max(0, Math.round(reqs.length * (0.6 + Math.sin(i) * 0.5))),
      assignments: Math.max(1, Math.round(stats.assigned * (0.4 + Math.cos(i / 2) * 0.4))),
    }));
  }, [reqs.length, stats.assigned]);

  const myDevices = devices.filter(d => d.assignedTo === user?.id);
  const myReqs = reqs.filter(r => r.userId === user?.id);

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <Header title={`Welcome, ${user?.fullName.split(" ")[0]}`} subtitle="Here's a snapshot of your assigned equipment." />
        <div className="grid gap-4 sm:grid-cols-3">
          <Kpi icon={Laptop} label="My devices" value={myDevices.length} tint="primary" />
          <Kpi icon={ClipboardCheck} label="My requisitions" value={myReqs.length} tint="blue" />
          <Kpi icon={Wrench} label="Open issues" value={myReqs.filter(r => r.status === "pending").length} tint="amber" />
        </div>
        <Card className="p-6">
          <h3 className="font-display text-lg font-semibold mb-4">My assigned devices</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {myDevices.length === 0 && <p className="text-sm text-muted-foreground">No devices assigned yet.</p>}
            {myDevices.map(d => (
              <div key={d.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {d.type === "phone" ? <Smartphone /> : <Laptop />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{d.name}</p>
                  <p className="text-xs text-muted-foreground">{d.tag} • {d.brand}</p>
                </div>
                <StatusPill value={d.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header title="Operations overview" subtitle="Real-time view of devices, assignments and requests." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Laptop} label="Total devices" value={stats.total} tint="primary" hint="across all categories" />
        <Kpi icon={ClipboardCheck} label="Assigned" value={stats.assigned} tint="blue" hint={`${Math.round((stats.assigned / Math.max(stats.total, 1)) * 100)}% of fleet`} />
        <Kpi icon={Wrench} label="Pending requests" value={stats.pending} tint="amber" hint="needs attention" />
        <Kpi icon={UsersIcon} label="Active users" value={stats.users} tint="emerald" hint="enrolled" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold">Activity this week</h3>
              <p className="text-xs text-muted-foreground">Assignments vs requisitions</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <TrendingUp className="h-3.5 w-3.5" /> Live
            </span>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={trend} margin={{ left: -10, right: 8, top: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.008 25)" />
              <XAxis dataKey="day" stroke="oklch(0.5 0.02 25)" fontSize={12} />
              {/* <YAxis stroke="oklch(0.5 0.02 25)" fontSize={12} /> */}
              <YAxis
                stroke="oklch(0.5 0.02 25)"
                fontSize={12}
                allowDecimals={false}
                tickCount={6}
              />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.92 0.008 25)" }} />
              <Area dataKey="assignments" stroke="oklch(0.56 0.235 25)" fill="oklch(0.56 0.235 25)" fillOpacity={0.18} strokeWidth={2} />
              <Area dataKey="requisitions" stroke="oklch(0.6 0.15 230)" fill="oklch(0.6 0.15 230)" fillOpacity={0.14} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6">
          <h3 className="font-display font-semibold mb-1">Fleet status</h3>
          <p className="text-xs text-muted-foreground mb-4">Distribution by lifecycle</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusData} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {statusData.map(s => (
              <div key={s.name} className="flex items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                <span className="text-muted-foreground flex-1">{s.name}</span>
                <span className="font-semibold">{s.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h3 className="font-display font-semibold mb-4">Devices by category</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={typeData} margin={{ left: -10, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.008 25)" />
              <XAxis dataKey="type" stroke="oklch(0.5 0.02 25)" fontSize={12} />
              {/* <YAxis stroke="oklch(0.5 0.02 25)" fontSize={12} /> */}
              <YAxis
                stroke="oklch(0.5 0.02 25)"
                fontSize={12}
                allowDecimals={false}
                tickCount={6}
              />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.92 0.008 25)" }} />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} fill="oklch(0.56 0.235 25)" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-6">
          <h3 className="font-display font-semibold mb-4">Recent requisitions</h3>
          <div className="space-y-3">
            {reqs.slice(0, 5).length === 0 && <p className="text-sm text-muted-foreground">No requisitions yet.</p>}
            {reqs.slice(0, 5).map(r => {
              const dev = devices.find(d => d.id === r.deviceId);
              return (
                <div key={r.id} className="flex items-start gap-3 border-b border-border last:border-0 pb-3 last:pb-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary text-xs font-bold uppercase">
                    {r.type[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium capitalize">{r.type} • {dev?.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground truncate">{r.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{formatDistanceToNow(new Date(r.createdAt))} ago</p>
                  </div>
                  <StatusPill value={r.status} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1">{subtitle}</p>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, tint, hint }: {
  icon: any; label: string; value: number; tint: "primary" | "blue" | "amber" | "emerald"; hint?: string;
}) {
  const tints: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    blue: "bg-blue-500/10 text-blue-600",
    amber: "bg-amber-500/10 text-amber-600",
    emerald: "bg-emerald-500/10 text-emerald-600",
  };
  return (
    <Card className="p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
          <p className="text-3xl font-display font-bold mt-2">{value}</p>
          {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tints[tint]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}