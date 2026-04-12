import React, { useState } from 'react';
import { SAMPLE_DATASETS } from '../../lib/sampleData';

/**
 * OnboardingModal
 * Shown once on first launch (controlled by 'cellextract_onboarded' in localStorage).
 * Lets the user load any combination of sample datasets to explore the app.
 *
 * Props:
 *   onClose        () => void   — called on Skip or after loading
 *   onLoadSamples  (datasets[]) => void — called with selected dataset objects
 */
export default function OnboardingModal({ onClose, onLoadSamples }) {
    const [selected, setSelected] = useState(new Set(SAMPLE_DATASETS.map(d => d.name)));
    const [loading, setLoading] = useState(false);

    const toggle = (name) => {
        setSelected(prev => {
            const next = new Set(prev);
            next.has(name) ? next.delete(name) : next.add(name);
            return next;
        });
    };

    const handleSkip = () => {
        localStorage.setItem('cellextract_onboarded', 'true');
        onClose();
    };

    const handleLoad = async () => {
        const chosen = SAMPLE_DATASETS.filter(d => selected.has(d.name));
        if (chosen.length === 0) { handleSkip(); return; }
        setLoading(true);
        try {
            await onLoadSamples(chosen);
        } finally {
            localStorage.setItem('cellextract_onboarded', 'true');
            setLoading(false);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="w-full max-w-2xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden">

                {/* Header */}
                <div className="px-8 pt-8 pb-6 border-b border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-orange-500/15 rounded-xl flex items-center justify-center">
                            <svg className="w-5 h-5 text-orange-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">Welcome to CellExtract</h2>
                            <p className="text-gray-400 text-sm">Your offline data-to-report pipeline</p>
                        </div>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-3">
                        {[
                            { icon: '📤', label: 'Upload', desc: 'Excel, CSV, PDF & Word' },
                            { icon: '✏️', label: 'Edit & Validate', desc: 'Fix data before it ships' },
                            { icon: '📄', label: 'Export', desc: 'One-click Word reports' },
                        ].map(item => (
                            <div key={item.label} className="bg-gray-800 rounded-xl p-3 text-center border border-gray-700">
                                <div className="text-2xl mb-1">{item.icon}</div>
                                <p className="text-white text-xs font-semibold">{item.label}</p>
                                <p className="text-gray-500 text-[10px] mt-0.5">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sample datasets */}
                <div className="px-8 py-6">
                    <p className="text-gray-300 text-sm font-semibold mb-1">Load sample data to explore</p>
                    <p className="text-gray-500 text-xs mb-4">Pre-built datasets let you test every feature without uploading your own files.</p>
                    <div className="space-y-2.5">
                        {SAMPLE_DATASETS.map(ds => (
                            <button
                                key={ds.name}
                                onClick={() => toggle(ds.name)}
                                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl border text-left transition-all ${
                                    selected.has(ds.name)
                                        ? 'border-orange-500/60 bg-orange-500/10'
                                        : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                                }`}
                            >
                                {/* Checkbox */}
                                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                                    selected.has(ds.name) ? 'border-orange-500 bg-orange-500' : 'border-gray-600'
                                }`}>
                                    {selected.has(ds.name) && (
                                        <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                        </svg>
                                    )}
                                </div>
                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <p className="text-white text-sm font-semibold">{ds.name}</p>
                                    <p className="text-gray-400 text-xs mt-0.5">{ds.description}</p>
                                </div>
                                {/* Meta */}
                                <div className="flex gap-2 shrink-0">
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-700 text-gray-400 border border-gray-600">
                                        {ds.headers.length} cols
                                    </span>
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-700 text-gray-400 border border-gray-600">
                                        {ds.rows.length} rows
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-8 pb-8 flex items-center justify-between">
                    <button
                        onClick={handleSkip}
                        className="text-gray-400 hover:text-white text-sm transition"
                    >
                        Skip — I'll upload my own files
                    </button>
                    <button
                        onClick={handleLoad}
                        disabled={loading || selected.size === 0}
                        className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                    >
                        {loading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Loading…
                            </>
                        ) : (
                            <>
                                Load {selected.size} Sample{selected.size !== 1 ? 's' : ''} →
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
