export const API = "https://school-album-u18c.onrender.com";

export interface Photo {
  id: number;
  filename: string;
  original: string;
  size: number;
  uploadedAt: string;
  url: string;
}

const TOKEN_KEY = "admin_token";

export const tokenStore = {
  get: (): string | null =>
    typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export async function fetchPhotos(): Promise<Photo[]> {
  const res = await fetch(`${API}/api/photos`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load photos");
  return res.json();
}

export async function login(password: string): Promise<string> {
  const res = await fetch(`${API}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Login failed");
  return data.token as string;
}

export async function uploadPhotos(files: File[]): Promise<{ uploaded: number }> {
  const token = tokenStore.get();
  if (!token) throw new Error("Not authenticated");
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  const res = await fetch(`${API}/api/admin/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data;
}

export async function deletePhoto(id: number): Promise<void> {
  const token = tokenStore.get();
  if (!token) throw new Error("Not authenticated");
  const res = await fetch(`${API}/api/admin/photos/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Delete failed");
  }
}