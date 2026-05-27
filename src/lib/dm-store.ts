import { z } from "zod";

export type Role = "superadmin" | "admin" | "user";
export type DeviceStatus = "available" | "assigned" | "maintenance" | "retired";
export type ReqStatus = "pending" | "approved" | "rejected" | "resolved";
export type ReqType = "lost" | "damaged" | "repair" | "replacement" | "return";

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  department: string;
  role: Role;
  password: string;
  createdAt: string;
  active: boolean;
}
export interface Device {
  id: string;
  tag: string;
  name: string;
  type: "laptop" | "phone" | "tablet" | "desktop" | "monitor" | "other";
  brand: string;
  model: string;
  serial: string;
  purchaseDate: string;
  status: DeviceStatus;
  assignedTo?: string | null;
  image?: string | null;
  notes?: string;
}
export interface Requisition {
  id: string;
  deviceId: string;
  userId: string;
  type: ReqType;
  message: string;
  status: ReqStatus;
  createdAt: string;
  resolvedAt?: string | null;
  adminNote?: string;
}
export interface Activity {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target?: string;
  at: string;
}

const K = {
  users: "dm.users",
  devices: "dm.devices",
  reqs: "dm.reqs",
  acts: "dm.acts",
  session: "dm.session",
  seeded: "dm.seeded.v2",
};

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

function read<T>(k: string, fb: T): T {
  if (typeof window === "undefined") return fb;
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : fb; } catch { return fb; }
}
function write<T>(k: string, v: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(k, JSON.stringify(v));
}

// Simple obfuscation (not real crypto, demo only)
export const hash = (s: string) => btoa(unescape(encodeURIComponent("dm$" + s)));

export function seed() {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(K.seeded)) return;
  const users: User[] = [
    { id: uid(), username: "superadmin", fullName: "Super Admin", email: "super@company.com", department: "IT", role: "superadmin", password: hash("super123"), createdAt: now(), active: true },
    { id: uid(), username: "admin", fullName: "Jane Admin", email: "admin@onfonmobile.com", department: "IT Operations", role: "admin", password: hash("admin123"), createdAt: now(), active: true },
    { id: uid(), username: "user", fullName: "John", email: "john@onfonmobile.com", department: "Marketing", role: "user", password: hash("user123"), createdAt: now(), active: true },
    { id: uid(), username: "sarah", fullName: "Sarah", email: "sarah@onfonmobile.com", department: "Sales", role: "user", password: hash("user123"), createdAt: now(), active: true },
    { id: uid(), username: "mike", fullName: "Mike", email: "mike@onfonmobile.com", department: "Engineering", role: "user", password: hash("user123"), createdAt: now(), active: true },
  ];
  const userId = users[2].id;
  const sarahId = users[3].id;
  const devices: Device[] = [
    { id: uid(), tag: "LP-0001", name: "MacBook Pro 14", type: "laptop", brand: "Apple", model: "M3 Pro", serial: "MB14X-001", purchaseDate: "2024-01-15", status: "assigned", assignedTo: userId },
    { id: uid(), tag: "LP-0002", name: "ThinkPad X1", type: "laptop", brand: "Lenovo", model: "Carbon Gen 11", serial: "TP-X1-002", purchaseDate: "2023-11-02", status: "assigned", assignedTo: sarahId },
    { id: uid(), tag: "PH-0001", name: "iPhone 15 Pro", type: "phone", brand: "Apple", model: "15 Pro", serial: "IP15-003", purchaseDate: "2024-03-10", status: "available" },
    { id: uid(), tag: "PH-0002", name: "Pixel 8", type: "phone", brand: "Google", model: "Pixel 8", serial: "PX8-004", purchaseDate: "2024-02-20", status: "maintenance" },
    { id: uid(), tag: "MN-0001", name: "Dell UltraSharp", type: "monitor", brand: "Dell", model: "U2723QE", serial: "DU-005", purchaseDate: "2023-09-12", status: "available" },
    { id: uid(), tag: "TB-0001", name: "iPad Air", type: "tablet", brand: "Apple", model: "Air M2", serial: "IPA-006", purchaseDate: "2024-04-01", status: "retired" },
  ];
  const reqs: Requisition[] = [
    { id: uid(), deviceId: devices[0].id, userId, type: "repair", message: "Battery drains too fast.", status: "pending", createdAt: now() },
  ];
  write(K.users, users);
  write(K.devices, devices);
  write(K.reqs, reqs);
  write(K.acts, [] as Activity[]);
  localStorage.setItem(K.seeded, "1");
}

export const store = {
  users: {
    list: () => read<User[]>(K.users, []),
    save: (u: User[]) => write(K.users, u),
    get: (id: string) => read<User[]>(K.users, []).find(x => x.id === id),
    byUsername: (u: string) => read<User[]>(K.users, []).find(x => x.username === u),
  },
  devices: {
    list: () => read<Device[]>(K.devices, []),
    save: (d: Device[]) => write(K.devices, d),
    get: (id: string) => read<Device[]>(K.devices, []).find(x => x.id === id),
  },
  reqs: {
    list: () => read<Requisition[]>(K.reqs, []),
    save: (r: Requisition[]) => write(K.reqs, r),
  },
  acts: {
    list: () => read<Activity[]>(K.acts, []),
    log: (a: Omit<Activity, "id" | "at">) => {
      const list = read<Activity[]>(K.acts, []);
      list.unshift({ ...a, id: uid(), at: now() });
      write(K.acts, list.slice(0, 500));
    },
  },
  session: {
    get: (): { userId: string } | null => read(K.session, null),
    set: (s: { userId: string } | null) => s ? write(K.session, s) : localStorage.removeItem(K.session),
  },
};

export const newId = uid;
export const isoNow = now;

export const userSchema = z.object({
  username: z.string().min(3).max(40),
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  department: z.string().min(1).max(60),
  role: z.enum(["superadmin", "admin", "user"]),
});
export const deviceSchema = z.object({
  tag: z.string().min(2),
  name: z.string().min(2),
  type: z.enum(["laptop", "phone", "tablet", "desktop", "monitor", "other"]),
  brand: z.string().min(1),
  model: z.string().min(1),
  serial: z.string().min(1),
  purchaseDate: z.string().min(4),
  status: z.enum(["available", "assigned", "maintenance", "retired"]),
});