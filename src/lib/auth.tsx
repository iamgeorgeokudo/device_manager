import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { seed, type Role, type User } from "./dm-store";
import { api } from "./api";

interface AuthCtx {
  user: User | null;
  login: (username: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  can: (perm: Permission) => boolean;
}

export type Permission =
  | "users:manage"
  | "users:view"
  | "devices:manage"
  | "devices:delete"
  | "devices:assign"
  | "reqs:manage"
  | "reqs:create"
  | "activity:view"
  | "password:edit_others";

const PERMS: Record<Permission, Role[]> = {
  "users:manage": ["superadmin"],
  "users:view": ["superadmin", "admin"],
  "devices:manage": ["superadmin", "admin"],
  "devices:delete": ["superadmin"],
  "devices:assign": ["superadmin", "admin"],
  "reqs:manage": ["superadmin", "admin"],
  "reqs:create": ["user"],
  "activity:view": ["superadmin"],
  "password:edit_others": ["superadmin", "admin"],
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const refresh = async () => {
    const me = await api.auth.me();
    setUser(me);
  };

  useEffect(() => {
    seed();
    void refresh();
  }, []);

  const value = useMemo<AuthCtx>(() => ({
    user,
    login: async (username, password) => {
      try {
        const r = await api.auth.login(username, password);
        setUser(r.user);
        return { ok: true };
      } catch (e: any) {
        return { ok: false, error: e?.message ?? "Login failed" };
      }
    },
    logout: async () => {
      await api.auth.logout();
      setUser(null);
    },
    refresh,
    can: (p) => !!user && PERMS[p].includes(user.role),
  }), [user]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside provider");
  return c;
}