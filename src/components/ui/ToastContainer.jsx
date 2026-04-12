import React from 'react';
import { useToasts } from '../../lib/toast';

const ICONS = {
    success: (
        <svg className="w-4 h-4 shrink-0 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
    ),
    error: (
        <svg className="w-4 h-4 shrink-0 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
    ),
    warning: (
        <svg className="w-4 h-4 shrink-0 text-yellow-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
    ),
    info: (
        <svg className="w-4 h-4 shrink-0 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
};

const STYLES = {
    success: 'border-green-500/40 bg-gray-900',
    error:   'border-red-500/40   bg-gray-900',
    warning: 'border-yellow-500/40 bg-gray-900',
    info:    'border-blue-500/40  bg-gray-900',
};

const BARS = {
    success: 'bg-green-500',
    error:   'bg-red-500',
    warning: 'bg-yellow-500',
    info:    'bg-blue-500',
};

/**
 * ToastContainer
 * Renders all active toasts in the bottom-right corner.
 * Place once inside ToastProvider, near the root of your layout.
 */
export default function ToastContainer() {
    const { toasts, dismiss } = useToasts();

    return (
        <div className="fixed bottom-8 right-4 z-[9999] flex flex-col gap-2 pointer-events-none" aria-live="polite">
            {toasts.map(t => (
                <div
                    key={t.id}
                    className={`pointer-events-auto flex items-start gap-3 min-w-[280px] max-w-sm px-4 py-3 rounded-xl border shadow-2xl ${STYLES[t.type]} animate-in slide-in-from-right-4`}
                    style={{ animation: 'toastIn 0.2s ease-out' }}
                >
                    {ICONS[t.type]}
                    <p className="flex-1 text-sm text-gray-200 leading-snug">{t.message}</p>
                    <button
                        onClick={() => dismiss(t.id)}
                        className="shrink-0 text-gray-500 hover:text-white transition mt-0.5"
                    >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                    {/* Animated bottom bar */}
                    <div className={`absolute bottom-0 left-0 h-0.5 rounded-b-xl ${BARS[t.type]} opacity-60`}
                        style={{ width: '100%', animation: 'toastBar 3.5s linear forwards' }}
                    />
                </div>
            ))}
            <style>{`
                @keyframes toastIn {
                    from { opacity: 0; transform: translateX(16px); }
                    to   { opacity: 1; transform: translateX(0); }
                }
                @keyframes toastBar {
                    from { width: 100%; }
                    to   { width: 0%; }
                }
            `}</style>
        </div>
    );
}
