
const API_BASE_URL = import.meta.env.VITE_API_URL || "";

export async function api(path, init) {
    const token = localStorage.getItem("lakatz_access");

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...init?.headers
        }
    });

    const body = await response.json();

    if (!response.ok) {
        throw new Error(body.error?.message || "Request failed");
    }

    return body.data;
}
