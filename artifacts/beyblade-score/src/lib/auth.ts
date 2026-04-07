import { ref, get, set } from "firebase/database";
import { db } from "./firebase";

export interface AdminCred {
  username: string;
  password: string;
}

export interface AdminConfig {
  admin1: AdminCred;
  admin2: AdminCred;
}

function generatePassword(len = 10): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: len }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

export async function ensureAdmins(): Promise<AdminConfig> {
  const r = ref(db, "config/admins");
  const snap = await get(r);
  if (snap.exists()) return snap.val() as AdminConfig;
  const config: AdminConfig = {
    admin1: { username: "Admin 1", password: generatePassword() },
    admin2: { username: "Admin 2", password: generatePassword() },
  };
  await set(r, config);
  return config;
}

export async function getAdminConfig(): Promise<AdminConfig | null> {
  const snap = await get(ref(db, "config/admins"));
  return snap.exists() ? (snap.val() as AdminConfig) : null;
}

export async function verifyAdmin(username: string, password: string): Promise<boolean> {
  const config = await getAdminConfig();
  if (!config) return false;
  return Object.values(config).some(
    (a) => a.username === username && a.password === password
  );
}
