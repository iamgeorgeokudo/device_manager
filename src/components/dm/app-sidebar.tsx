import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Laptop, Users, ClipboardList, UserCircle, Activity, Smartphone, LogOut,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import logo from "@/assets/onfon-logo.png";

export function AppSidebar() {
  const { user, logout, can } = useAuth();
  const path = useRouterState({ select: (r) => r.location.pathname });

  const items = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: true },
    { to: "/devices", label: "Devices", icon: Laptop, show: can("devices:manage") },
    { to: "/my-device", label: "My Device", icon: Smartphone, show: user?.role === "user" },
    { to: "/requisitions", label: "Requisitions", icon: ClipboardList, show: true },
    { to: "/users", label: "Users", icon: Users, show: can("users:view") },
    { to: "/activity", label: "Activity Log", icon: Activity, show: can("activity:view") },
    { to: "/profile", label: "My Profile", icon: UserCircle, show: true },
  ].filter(i => i.show);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white p-1 shrink-0">
            <img src={logo} alt="Onfon Mobile" className="h-full w-full object-contain" />
          </div>
          <div className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="font-display font-bold text-sidebar-foreground">Onfon Mobile</span>
            <span className="text-[10px] uppercase tracking-wider text-sidebar-foreground/60">Asset Manager</span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map(it => (
                <SidebarMenuItem key={it.to}>
                  <SidebarMenuButton asChild isActive={path === it.to} tooltip={it.label}>
                    <Link to={it.to}>
                      <it.icon className="h-4 w-4" />
                      <span>{it.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground font-semibold">
            {user?.fullName?.[0] ?? "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-sidebar-foreground">{user?.fullName}</p>
            <p className="text-[11px] text-sidebar-foreground/60 truncate">{user?.email}</p>
          </div>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent" onClick={() => { void logout(); }} title="Logout">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}