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

export async function promoteHeader(uploadId, rowIndex) {
    const res = await authFetch(`/api/uploads/${uploadId}/promote-header/${rowIndex}`, {
        method: 'POST'
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Promotion failed');
    return json.data;
}

export async function updateRow(uploadId, rowIndex, updatedRowData) {
    const res = await authFetch(`/api/uploads/${uploadId}/rows/${rowIndex}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRowData)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Update failed');
    return json.data;
}
