import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2, Search, KeyRound } from "lucide-react";
import { userSchema, type User } from "@/lib/dm-store";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Confirm } from "@/components/dm/confirm";
import { StatusPill } from "@/components/dm/status-pill";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/users")({
  component: UsersPage,
  head: () => ({ meta: [{ title: "Users" }] }),
});

const PAGE = 8;

function UsersPage() {
  const { user, can } = useAuth();
  const nav = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [q, setQ] = useState("");
  const [roleF, setRoleF] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [pwUser, setPwUser] = useState<User | null>(null);

  const refresh = async () => setUsers(await api.users.list());
  useEffect(() => { void refresh(); }, []);
  useEffect(() => { if (!can("users:view")) nav({ to: "/dashboard", replace: true }); }, [can, nav]);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return users.filter(u =>
      (roleF === "all" || u.role === roleF) &&
      (u.fullName.toLowerCase().includes(s) || u.username.toLowerCase().includes(s) || u.email.toLowerCase().includes(s))
    );
  }, [users, q, roleF]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const view = filtered.slice((page - 1) * PAGE, page * PAGE);

  const remove = async (u: User) => {
    await api.users.remove(u.id);
    await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: "Deleted user", target: u.username });
    toast.success("User deleted");
    await refresh();
  };

  const canManage = can("users:manage");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Users</h1>
          <p className="text-muted-foreground">Manage employees and access roles.</p>
        </div>
        {canManage && (
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}>
            <DialogTrigger asChild><Button onClick={() => setEditing(null)}><Plus className="h-4 w-4" /> Add user</Button></DialogTrigger>
            <UserForm user={editing} onClose={() => { setOpen(false); setEditing(null); void refresh(); }} />
          </Dialog>
        )}
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search users…" className="pl-9" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
          </div>
          <Select value={roleF} onValueChange={(v) => { setRoleF(v); setPage(1); }}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="superadmin">Superadmin</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="user">User</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead className="hidden lg:table-cell">Department</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {view.map(u => (
              <TableRow key={u.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold">{u.fullName[0]}</div>
                    <div>
                      <p className="font-medium">{u.fullName}</p>
                      <p className="text-xs text-muted-foreground">@{u.username}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-sm">{u.email}</TableCell>
                <TableCell className="hidden lg:table-cell text-sm">{u.department}</TableCell>
                <TableCell><StatusPill value={u.role} /></TableCell>
                <TableCell><StatusPill value={u.active ? "available" : "retired"} /></TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {can("password:edit_others") && (
                      <Button size="icon" variant="ghost" title="Reset password" onClick={() => setPwUser(u)}>
                        <KeyRound className="h-4 w-4" />
                      </Button>
                    )}
                    {canManage && <Button size="icon" variant="ghost" onClick={() => { setEditing(u); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>}
                    {canManage && u.id !== user!.id && (
                      <Confirm title="Delete user?" description={`This removes ${u.fullName}. Continue?`} destructive confirmText="Delete" onConfirm={() => remove(u)}
                        trigger={<Button size="icon" variant="ghost" className="text-destructive"><Trash2 className="h-4 w-4" /></Button>} />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {view.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No users found.</TableCell></TableRow>}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between px-4 py-3 border-t border-border text-sm">
          <span className="text-muted-foreground">{filtered.length} item{filtered.length !== 1 ? "s" : ""}</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="text-muted-foreground">Page {page} of {pages}</span>
            <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </Card>

      {pwUser && <PasswordDialog target={pwUser} onClose={() => { setPwUser(null); void refresh(); }} />}
    </div>
  );
}

function UserForm({ user, onClose }: { user: User | null; onClose: () => void }) {
  const { user: me } = useAuth();
  const [form, setForm] = useState<Partial<User>>(user ?? { username: "", fullName: "", email: "", department: "", role: "user", active: true });
  const [pw, setPw] = useState("");
  const commit = async () => {
    const parsed = userSchema.safeParse(form);
    if (!parsed.success) { toast.error("Check the form: " + parsed.error.errors[0]?.message); return; }
    try {
      if (user) {
        await api.users.update(user.id, form);
        await api.activity.log({ actorId: me!.id, actorName: me!.fullName, action: "Updated user", target: form.username });
        toast.success("User updated");
      } else {
        if (pw.length < 6) { toast.error("Password must be at least 6 characters"); return; }
        await api.users.create({ ...(form as any), password: pw });
        await api.activity.log({ actorId: me!.id, actorName: me!.fullName, action: "Created user", target: form.username });
        toast.success("User created");
      }
      onClose();
    } catch (e: any) {
      toast.error(e?.message ?? "Save failed");
    }
  };
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>{user ? "Edit user" : "Add user"}</DialogTitle></DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name"><Input value={form.fullName ?? ""} onChange={e => setForm({ ...form, fullName: e.target.value })} /></Field>
        <Field label="Username"><Input value={form.username ?? ""} onChange={e => setForm({ ...form, username: e.target.value })} /></Field>
        <Field label="Email"><Input type="email" value={form.email ?? ""} onChange={e => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Department"><Input value={form.department ?? ""} onChange={e => setForm({ ...form, department: e.target.value })} /></Field>
        <Field label="Role">
          <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as User["role"] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="superadmin">Superadmin</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="user">User</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Status">
          <Select value={form.active ? "1" : "0"} onValueChange={(v) => setForm({ ...form, active: v === "1" })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Active</SelectItem>
              <SelectItem value="0">Disabled</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {!user && (
          <Field label="Initial password" className="sm:col-span-2">
            <Input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Min. 6 characters" />
          </Field>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Confirm title="Save user?" description="Confirm to commit changes." confirmText="Save" onConfirm={commit}
          trigger={<Button>{user ? "Save" : "Create"}</Button>} />
      </DialogFooter>
    </DialogContent>
  );
}

function PasswordDialog({ target, onClose }: { target: User; onClose: () => void }) {
  const { user: me } = useAuth();
  const [pw, setPw] = useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Reset password for {target.fullName}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Set a new password the user can sign in with.</p>
        <Input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password (min 6 chars)" />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Confirm title="Reset password?" description={`Reset ${target.fullName}'s password? They'll need to use the new password to sign in.`} confirmText="Reset"
            onConfirm={async () => {
              if (pw.length < 6) { toast.error("Min 6 characters"); return; }
              await api.users.resetPassword(target.id, pw);
              await api.activity.log({ actorId: me!.id, actorName: me!.fullName, action: "Reset password", target: target.username });
              toast.success("Password reset");
              onClose();
            }}
            trigger={<Button>Reset password</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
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