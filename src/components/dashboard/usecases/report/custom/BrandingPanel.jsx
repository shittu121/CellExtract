import React, { useState, useEffect, useRef, useCallback } from 'react';
import { loadBranding, saveBranding } from '../../../../../lib/brandingStorage';

const FONT_OPTIONS = ['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Courier New', 'Trebuchet MS'];

/**
 * BrandingPanel
 * A slide-out right-side drawer for configuring report branding.
 * Settings are persisted to localStorage via brandingStorage.
 *
 * Props:
 *   isOpen   boolean
 *   onClose  () => void
 */
export default function BrandingPanel({ isOpen, onClose }) {
    const [settings, setSettings] = useState(loadBranding);
    const saveTimer = useRef(null);

    // Debounced auto-save on every change
    const persist = useCallback((next) => {
        clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => saveBranding(next), 400);
    }, []);

    useEffect(() => () => clearTimeout(saveTimer.current), []);

    const update = (key, value) => {
        const next = { ...settings, [key]: value };
        setSettings(next);
        persist(next);
    };

    // Logo: read file as base64 data URL
    const handleLogo = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => update('logoDataUrl', ev.target.result);
        reader.readAsDataURL(file);
    };

    return (
        <>
            {/* Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/30"
                    onClick={onClose}
                />
            )}

            {/* Drawer */}
            <div
                className={`fixed top-0 right-0 h-full w-80 bg-gray-900 border-l border-gray-700 shadow-2xl z-40 flex flex-col transition-transform duration-300 ${
                    isOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
                    <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                        </svg>
                        <h3 className="text-white font-semibold text-sm">Report Branding</h3>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition p-1 rounded">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Fields */}
                <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">

                    {/* Company Name */}
                    <div>
                        <label className="block text-gray-300 text-xs font-semibold mb-1.5 uppercase tracking-wider">Company / Organisation Name</label>
                        <input
                            type="text"
                            value={settings.companyName}
                            onChange={e => update('companyName', e.target.value)}
                            placeholder="e.g. Acme Corporation"
                            className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder:text-gray-600"
                        />
                        <p className="text-gray-500 text-xs mt-1">Appears in the document header above the report title.</p>
                    </div>

                    {/* Logo */}
                    <div>
                        <label className="block text-gray-300 text-xs font-semibold mb-1.5 uppercase tracking-wider">Logo</label>
                        {settings.logoDataUrl ? (
                            <div className="flex items-center gap-3 mb-2">
                                <img src={settings.logoDataUrl} alt="Logo preview" className="h-10 max-w-[120px] object-contain bg-white rounded p-1" />
                                <button
                                    onClick={() => update('logoDataUrl', null)}
                                    className="text-red-400 hover:text-red-300 text-xs transition"
                                >
                                    Remove
                                </button>
                            </div>
                        ) : null}
                        <label className="flex items-center gap-2 cursor-pointer bg-gray-800 border border-dashed border-gray-600 rounded-lg px-3 py-2.5 hover:border-purple-500 transition text-sm text-gray-400 hover:text-gray-200">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            {settings.logoDataUrl ? 'Replace logo' : 'Upload logo (PNG, JPG, SVG)'}
                            <input type="file" accept="image/*" onChange={handleLogo} className="hidden" />
                        </label>
                    </div>

                    {/* Primary colour */}
                    <div>
                        <label className="block text-gray-300 text-xs font-semibold mb-1.5 uppercase tracking-wider">Accent Colour</label>
                        <div className="flex items-center gap-3">
                            <input
                                type="color"
                                value={settings.primaryColor}
                                onChange={e => update('primaryColor', e.target.value)}
                                className="w-10 h-10 rounded-lg border border-gray-700 cursor-pointer bg-transparent"
                            />
                            <input
                                type="text"
                                value={settings.primaryColor}
                                onChange={e => {
                                    if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) update('primaryColor', e.target.value);
                                }}
                                className="flex-1 bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                            />
                        </div>
                        <p className="text-gray-500 text-xs mt-1">Used for headings and table header rows in exported documents.</p>
                    </div>

                    {/* Font family */}
                    <div>
                        <label className="block text-gray-300 text-xs font-semibold mb-1.5 uppercase tracking-wider">Font Family</label>
                        <select
                            value={settings.fontFamily}
                            onChange={e => update('fontFamily', e.target.value)}
                            className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                            {FONT_OPTIONS.map(f => (
                                <option key={f} value={f}>{f}</option>
                            ))}
                        </select>
                    </div>

                    {/* Preview strip */}
                    <div>
                        <label className="block text-gray-300 text-xs font-semibold mb-1.5 uppercase tracking-wider">Preview</label>
                        <div
                            className="bg-white rounded-lg p-4 text-xs border border-gray-600"
                            style={{ fontFamily: settings.fontFamily }}
                        >
                            {settings.logoDataUrl && (
                                <img src={settings.logoDataUrl} alt="" className="h-8 mb-2 object-contain" />
                            )}
                            {settings.companyName && (
                                <p className="font-bold text-sm mb-1" style={{ color: settings.primaryColor }}>
                                    {settings.companyName}
                                </p>
                            )}
                            <p className="font-bold text-base mb-1" style={{ color: settings.primaryColor }}>Report Title</p>
                            <p className="text-gray-600 text-xs">Body text in {settings.fontFamily}. Tables and headings will use the accent colour above.</p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-4 border-t border-gray-800">
                    <p className="text-gray-500 text-[11px] text-center">Settings save automatically and apply to all exports</p>
                </div>
            </div>
        </>
    );
}
