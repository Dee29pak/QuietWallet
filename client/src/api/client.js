import { useAuthStore } from "../store/authStore";

const BASE_URL = import.meta.env.VITE_API_URL;

export async function api(path, {method = "GET", body} = {}) {
    const token = useAuthStore.getState().token;

    const res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => ({}));

    // Token expired or invalid: log the user out so they land on the login page
    if(res.status === 401 && token) {
        useAuthStore.getState().logout();
    }

    if(!res.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}