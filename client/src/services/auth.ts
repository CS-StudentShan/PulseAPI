import api from "./api";

export interface AuthStatus {
  mode: "public" | "unconfigured" | "admin";
  canWrite: boolean;
}

let sessionToken: string | null = null;

export function adminHeaders(): Record<string, string> {
  return sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {};
}

export async function getAuthStatus() {
  const response = await api.get<AuthStatus>("/auth/status", { headers: adminHeaders() });
  return response.data;
}

export async function loginAdmin(key: string) {
  const response = await api.post<{ token: string; expiresAt: string }>("/auth/login", { key });
  sessionToken = response.data.token;
}

export async function logoutAdmin() {
  const headers = adminHeaders();
  sessionToken = null;
  await api.post("/auth/logout", {}, { headers });
}
