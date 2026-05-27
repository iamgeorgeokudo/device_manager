import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/dm/app-sidebar";
import logo from "@/assets/onfon-logo.png";

export const Route = createFileRoute("/_authenticated")({
  component: Layout,
});

function Layout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (!user) navigate({ to: "/login", replace: true }); }, [user, navigate]);
  if (!user) return null;
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-muted/30">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center gap-3 border-b border-border bg-background px-4 sticky top-0 z-30">
            <SidebarTrigger />
            <Link to="/dashboard" className="flex items-center gap-2">
              <img src={logo} alt="Onfon Mobile" className="h-8 w-8 object-contain" />
              <span className="font-display font-semibold hidden sm:inline">Onfon Mobile</span>
            </Link>
            <div className="flex-1" />
            <span className="hidden sm:inline text-sm font-semibold">{user.fullName}</span>
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}