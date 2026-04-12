/**
 * reportStorage.js
 * Persist and restore custom report drafts using localStorage.
 * Each draft is stored under a key derived from the report name.
 */

const PREFIX = 'cellextract_report_';

function storageKey(reportName) {
    return PREFIX + reportName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

/**
 * Save a draft.
 * @param {string} reportName
 * @param {Array}  blocks
 */
export function saveDraft(reportName, blocks) {
    if (!reportName?.trim()) return;
    try {
        localStorage.setItem(storageKey(reportName), JSON.stringify({
            reportName: reportName.trim(),
            blocks,
            savedAt: new Date().toISOString(),
        }));
    } catch {
        // Storage full or unavailable — silently skip
    }
}

/**
 * Load a draft by report name.
 * @param {string} reportName
 * @returns {{ reportName, blocks, savedAt } | null}
 */
export function loadDraft(reportName) {
    if (!reportName?.trim()) return null;
    try {
        const raw = localStorage.getItem(storageKey(reportName));
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/**
 * Delete a draft.
 * @param {string} reportName
 */
export function deleteDraft(reportName) {
    if (!reportName?.trim()) return;
    try {
        localStorage.removeItem(storageKey(reportName));
    } catch { /* ignore */ }
}

/**
 * Return all saved drafts, newest first.
 * @returns {Array<{ reportName, blocks, savedAt }>}
 */
export function listDrafts() {
    const drafts = [];
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key?.startsWith(PREFIX)) {
                try {
                    const parsed = JSON.parse(localStorage.getItem(key));
                    if (parsed?.reportName && parsed?.blocks) drafts.push(parsed);
                } catch { /* skip corrupt entries */ }
            }
        }
    } catch { /* ignore */ }
    return drafts.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
}

/**
 * Human-readable time since save (e.g. "2 minutes ago").
 * @param {string} isoString
 */
export function timeAgo(isoString) {
    const diff = Math.floor((Date.now() - new Date(isoString)) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(isoString).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}
