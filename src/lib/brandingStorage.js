/**
 * brandingStorage.js
 * Persist report branding settings (company name, logo, color, font)
 * in localStorage so they apply to every Word export automatically.
 */

const STORAGE_KEY = 'cellextract_branding';

export function defaultBranding() {
    return {
        companyName:  '',
        logoDataUrl:  null,
        primaryColor: '#f97316',   // orange-500 — matches app accent
        fontFamily:   'Calibri',
    };
}

export function loadBranding() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultBranding();
        return { ...defaultBranding(), ...JSON.parse(raw) };
    } catch {
        return defaultBranding();
    }
}

export function saveBranding(settings) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
        // Quota exceeded or private mode — silently ignore
    }
}
