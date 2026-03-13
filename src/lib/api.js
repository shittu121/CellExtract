export const API_BASE = 'http://localhost:5000';

export function getToken() {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('token') || '';
}

export async function authFetch(path, options = {}) {
    const url = `${API_BASE}${path}`;
    console.log(`[API] Fetching: ${url}`);

    return fetch(url, {
        ...options,
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            ...(options.headers || {}),
        },
    });
}
