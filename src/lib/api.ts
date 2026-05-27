// Unified async API client.
// - When VITE_API_BASE_URL is set, talks to a Flask backend.
// - Otherwise falls back to localStorage (dm-store) so the UI is usable offline.
// JWT bearer token persisted in localStorage under "dm.token".

import {
  hash,
  isoNow,
  newId,
  store,
  type Activity,
  type Device,
  type Requisition,
  type User,
} from "./dm-store";

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "");
const TOKEN_KEY = "dm.token";

export const isRemote = () => !!BASE;

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string | null) => {
    if (typeof window === "undefined") return;
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  },
};

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  const tok = tokenStore.get();
  if (tok) headers["Authorization"] = `Bearer ${tok}`;
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try { const j = await res.json(); msg = j.error ?? j.message ?? msg; } catch { /* noop */ }
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ---------- AUTH ----------
export const authApi = {
  async login(username: string, password: string): Promise<{ token: string | null; user: User }> {
    if (isRemote()) {
      const r = await http<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      tokenStore.set(r.token);
      return r;
    }
    const u = store.users.byUsername(username.trim());
    if (!u) throw new Error("User not found");
    if (!u.active) throw new Error("Account disabled");
    if (u.password !== hash(password)) throw new Error("Invalid credentials");
    store.session.set({ userId: u.id });
    store.acts.log({ actorId: u.id, actorName: u.fullName, action: "Logged in" });
    return { token: null, user: u };
  },
  async logout(): Promise<void> {
    if (isRemote()) {
      try { await http("/auth/logout", { method: "POST" }); } catch { /* ignore */ }
      tokenStore.set(null);
      return;
    }
    const s = store.session.get();
    if (s) {
      const u = store.users.get(s.userId);
      if (u) store.acts.log({ actorId: u.id, actorName: u.fullName, action: "Logged out" });
    }
    store.session.set(null);
  },
  async me(): Promise<User | null> {
    if (isRemote()) {
      if (!tokenStore.get()) return null;
      try { return await http<User>("/auth/me"); } catch { tokenStore.set(null); return null; }
    }
    const s = store.session.get();
    return s ? store.users.get(s.userId) ?? null : null;
  },
};

// ---------- USERS ----------
export const usersApi = {
  list: () => isRemote() ? http<User[]>("/users") : Promise.resolve(store.users.list()),
  create: async (u: Omit<User, "id" | "createdAt" | "password"> & { password: string }) => {
    if (isRemote()) return http<User>("/users", { method: "POST", body: JSON.stringify(u) });
    const list = store.users.list();
    if (list.some(x => x.username === u.username)) throw new Error("Username already exists");
    const created: User = { ...u, id: newId(), createdAt: isoNow(), password: hash(u.password) };
    store.users.save([created, ...list]);
    return created;
  },
  update: async (id: string, patch: Partial<User>) => {
    if (isRemote()) return http<User>(`/users/${id}`, { method: "PUT", body: JSON.stringify(patch) });
    const list = store.users.list().map(x => x.id === id ? { ...x, ...patch } : x);
    store.users.save(list);
    return list.find(x => x.id === id)!;
  },
  remove: async (id: string) => {
    if (isRemote()) return http<void>(`/users/${id}`, { method: "DELETE" });
    store.users.save(store.users.list().filter(x => x.id !== id));
  },
  resetPassword: async (id: string, password: string) => {
    if (isRemote()) return http<void>(`/users/${id}/password`, { method: "POST", body: JSON.stringify({ password }) });
    const list = store.users.list().map(u => u.id === id ? { ...u, password: hash(password) } : u);
    store.users.save(list);
  },
  changeOwnPassword: async (current: string, next: string) => {
    if (isRemote()) return http<void>("/users/me/password", { method: "POST", body: JSON.stringify({ current, next }) });
    const me = await authApi.me();
    if (!me) throw new Error("Not authenticated");
    if (me.password !== hash(current)) throw new Error("Current password is incorrect");
    const list = store.users.list().map(u => u.id === me.id ? { ...u, password: hash(next) } : u);
    store.users.save(list);
  },
};

// ---------- DEVICES ----------
export const devicesApi = {
  list: () => isRemote() ? http<Device[]>("/devices") : Promise.resolve(store.devices.list()),
  create: async (d: Omit<Device, "id">) => {
    if (isRemote()) return http<Device>("/devices", { method: "POST", body: JSON.stringify(d) });
    const created: Device = { ...d, id: newId() };
    store.devices.save([created, ...store.devices.list()]);
    return created;
  },
  update: async (id: string, patch: Partial<Device>) => {
    if (isRemote()) return http<Device>(`/devices/${id}`, { method: "PUT", body: JSON.stringify(patch) });
    const list = store.devices.list().map(x => x.id === id ? { ...x, ...patch } : x);
    store.devices.save(list);
    return list.find(x => x.id === id)!;
  },
  remove: async (id: string) => {
    if (isRemote()) return http<void>(`/devices/${id}`, { method: "DELETE" });
    store.devices.save(store.devices.list().filter(x => x.id !== id));
  },
  assign: async (id: string, userId: string | null) => {
    if (isRemote()) return http<Device>(`/devices/${id}/assign`, { method: "POST", body: JSON.stringify({ userId }) });
    const list = store.devices.list().map(x => x.id === id
      ? { ...x, assignedTo: userId, status: (userId ? "assigned" : "available") as Device["status"] }
      : x);
    store.devices.save(list);
    return list.find(x => x.id === id)!;
  },
};

// ---------- REQUISITIONS ----------
export const reqsApi = {
  list: () => isRemote() ? http<Requisition[]>("/requisitions") : Promise.resolve(store.reqs.list()),
  create: async (r: Omit<Requisition, "id" | "createdAt" | "status"> & { status?: Requisition["status"] }) => {
    if (isRemote()) return http<Requisition>("/requisitions", { method: "POST", body: JSON.stringify(r) });
    const created: Requisition = { ...r, id: newId(), createdAt: isoNow(), status: r.status ?? "pending" };
    store.reqs.save([created, ...store.reqs.list()]);
    return created;
  },
  setStatus: async (id: string, status: Requisition["status"]) => {
    if (isRemote()) return http<Requisition>(`/requisitions/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
    const list = store.reqs.list().map(x => x.id === id
      ? { ...x, status, resolvedAt: status === "resolved" || status === "rejected" ? new Date().toISOString() : null }
      : x);
    store.reqs.save(list);
    return list.find(x => x.id === id)!;
  },
};

// ---------- ACTIVITY ----------
export const activityApi = {
  list: () => isRemote() ? http<Activity[]>("/activity") : Promise.resolve(store.acts.list()),
  log: async (a: Omit<Activity, "id" | "at">) => {
    if (isRemote()) {
      // Backend should auto-record from authenticated actions; this is a no-op fallback.
      try { await http("/activity", { method: "POST", body: JSON.stringify(a) }); } catch { /* ignore */ }
      return;
    }
    store.acts.log(a);
  },
};

export const api = {
  auth: authApi,
  users: usersApi,
  devices: devicesApi,
  reqs: reqsApi,
  activity: activityApi,
};