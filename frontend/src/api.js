
const API_BASE_URL = import.meta.env.VITE_API_URL || "";

// Shared promise prevents multiple simultaneous requests from
// trying to rotate the same refresh token.
let refreshPromise = null;

function clearSession() {
    localStorage.removeItem("lakatz_access");
    localStorage.removeItem("lakatz_refresh");
    localStorage.removeItem("lakatz_role");
}

async function refreshAccessToken() {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        const refreshToken = localStorage.getItem("lakatz_refresh");

        if (!refreshToken) {
            clearSession();
            throw new Error("Your session has expired. Please sign in again.");
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ refreshToken })
            });

            const body = await response.json();

            if (!response.ok || !body.data?.accessToken || !body.data?.refreshToken) {
                throw new Error(
                    body.error?.message || "Session renewal failed"
                );
            }

            localStorage.setItem("lakatz_access", body.data.accessToken);
            localStorage.setItem("lakatz_refresh", body.data.refreshToken);

            return body.data.accessToken;
        } catch (error) {
            clearSession();
            throw new Error(
                error instanceof Error
                    ? error.message
                    : "Your session has expired. Please sign in again."
            );
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

async function sendRequest(path, init, token) {
    return fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...init?.headers
        }
    });
}

export async function api(path, init = {}) {
    let token = localStorage.getItem("lakatz_access");

    let response = await sendRequest(path, init, token);

    const isAuthEndpoint = [
        "/api/auth/login",
        "/api/auth/register",
        "/api/auth/refresh"
    ].some(endpoint => path.startsWith(endpoint));

    // Only renew when an authenticated request fails with 401.
    if (response.status === 401 && !isAuthEndpoint) {
        try {
            token = await refreshAccessToken();

            // Retry the original request once with the new token.
            response = await sendRequest(path, init, token);
        } catch (error) {
            throw error;
        }
    }

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            body.error?.message || "Request failed"
        );
    }

    return body.data;
}
