import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import logo from "@/assets/onfon-logo.png";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({ meta: [{ title: "Sign in" }] }),
});

function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) navigate({ to: "/dashboard", replace: true }); }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await login(u, p);
    setBusy(false);
    if (r.ok) { toast.success("Welcome back!"); navigate({ to: "/dashboard" }); }
    else toast.error(r.error);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center gap-3 mb-8">
          <img src={logo} alt="Onfon Mobile" className="h-20 w-20 object-contain" />
          <span className="font-display font-bold text-xl">Onfon Mobile</span>
        </div>
        <Card className="w-full p-8 border-border">
          <div className="space-y-2 mb-8">
            <h2 className="text-2xl font-display font-bold">Sign in</h2>
            <p className="text-sm text-muted-foreground">Use your work credentials to continue.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="u">Username</Label>
              <Input id="u" value={u} onChange={e => setU(e.target.value)} autoFocus required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p">Password</Label>
              <Input id="p" type="password" value={p} onChange={e => setP(e.target.value)} required />
            </div>
            <Button type="submit" disabled={busy} className="w-full h-11 text-base font-semibold">
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>
            {/* <div className="mt-6 rounded-lg border border-dashed border-border bg-muted/30 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground mb-1">Demo accounts</p>
            <p>superadmin / super123</p>
            <p>admin / admin123</p>
            <p>user / user123</p>
            </div> */}
        </Card>
      </div>
    </div>
  );
}