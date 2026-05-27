import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Confirm } from "@/components/dm/confirm";
import { toast } from "sonner";
import { Lock, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  component: ProfilePage,
  head: () => ({ meta: [{ title: "My profile" }] }),
});

function ProfilePage() {
  const { user, refresh } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [conf, setConf] = useState("");

  const canEditOwnPassword = user?.role !== "user";

  const saveProfile = async () => {
    await api.users.update(user!.id, { fullName, email, department });
    await api.activity.log({ actorId: user!.id, actorName: fullName, action: "Updated own profile" });
    toast.success("Profile updated");
    await refresh();
  };

  const changePassword = async () => {
    if (!canEditOwnPassword) return;
    if (next.length < 6) { toast.error("New password too short"); return; }
    if (next !== conf) { toast.error("Passwords do not match"); return; }
    try {
      await api.users.changeOwnPassword(cur, next);
      await api.activity.log({ actorId: user!.id, actorName: user!.fullName, action: "Changed own password" });
      toast.success("Password changed");
      setCur(""); setNext(""); setConf("");
      await refresh();
    } catch (e: any) {
      toast.error(e?.message ?? "Could not change password");
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">My profile</h1>
        <p className="text-muted-foreground">Manage your personal information and credentials.</p>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="font-display font-semibold">Personal details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Full name</Label>
            <Input value={fullName} onChange={e => setFullName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Department</Label>
            <Input value={department} onChange={e => setDepartment(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Username</Label>
            <Input value={user?.username} disabled />
          </div>
        </div>
        <Confirm title="Save profile?" onConfirm={saveProfile}
          trigger={<Button>Save changes</Button>} />
      </Card>

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-primary" />
          <h2 className="font-display font-semibold">Password</h2>
        </div>
        {!canEditOwnPassword ? (
          <div className="flex items-start gap-3 rounded-lg border border-amber-300/50 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-semibold text-amber-900 dark:text-amber-200">Password changes are managed by your administrator.</p>
              <p className="text-amber-800/80 dark:text-amber-200/80 mt-1">For security reasons, employees can't update their own password. Please contact an admin or superadmin to reset it for you.</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Current password</Label>
              <Input type="password" value={cur} onChange={e => setCur(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>New password</Label>
              <Input type="password" value={next} onChange={e => setNext(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Confirm new password</Label>
              <Input type="password" value={conf} onChange={e => setConf(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Confirm title="Change password?" description="You'll keep your session, but the new password is required next sign in." onConfirm={changePassword}
                trigger={<Button>Update password</Button>} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}