export interface ApiResponse<T> {
  success: boolean;
  data: T;
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem("lakatz_access");
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers
    }
  });
  const body = await response.json() as ApiResponse<T> & { error?: { message: string } };
  if (!response.ok) throw new Error(body.error?.message || "Request failed");
  return body.data;
}
