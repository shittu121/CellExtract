export const API_BASE = 'http://localhost:5000';

/**
 * Convert a caught error into a user-friendly message.
 * Detects network/connection failures and returns a clear message.
 */
export function getErrorMessage(err) {
    if (!err) return 'An unexpected error occurred.';
    // fetch() throws TypeError when there is no network connection
    if (
        err instanceof TypeError ||
        err.message === 'Failed to fetch' ||
        err.message?.includes('Failed to fetch') ||
        err.message?.includes('NetworkError') ||
        err.message?.includes('Network request failed') ||
        err.message?.includes('ERR_CONNECTION_REFUSED') ||
        err.message?.includes('ERR_INTERNET_DISCONNECTED')
    ) {
        return 'Unable to connect to the server. Please check your internet connection and try again.';
    }
    return err.message || 'An unexpected error occurred.';
}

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

export async function deleteRow(uploadId, rowIndex) {
    const res = await authFetch(`/api/uploads/${uploadId}/rows/${rowIndex}`, {
        method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Delete failed');
    return json.data;
}

export async function renameHeader(uploadId, colName, newName) {
    const res = await authFetch(`/api/uploads/${uploadId}/headers/${encodeURIComponent(colName)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_name: newName }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Rename failed');
    return json.data;
}

export async function appendRows(uploadId, rows) {
    const res = await authFetch(`/api/uploads/${uploadId}/rows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rows),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to append rows');
    return json.data;
}

export async function createDataset(name, category, headers, rows = []) {
    const res = await authFetch('/api/uploads/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category, headers, rows }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create dataset');
    return json.data;
}

export async function deleteColumn(uploadId, colName) {
    const res = await authFetch(
        `/api/uploads/${uploadId}/columns/${encodeURIComponent(colName)}`,
        { method: 'DELETE' }
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete column');
    return json.data;
}

export async function clearColumnData(uploadId, colName) {
    const res = await authFetch(
        `/api/uploads/${uploadId}/columns/${encodeURIComponent(colName)}/data`,
        { method: 'DELETE' }
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to clear column data');
    return json.data;
}

export async function setColumnTypes(uploadId, types) {
    const res = await authFetch(`/api/uploads/${uploadId}/column-types`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(types),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update column types');
    return json.data;
}
