import React from 'react';

/**
 * ConfirmModal
 * A dark-themed replacement for window.confirm / window.alert.
 *
 * Props:
 *   title      string          — bold heading (required)
 *   message    string          — body text
 *   confirmLabel string        — default "Confirm"
 *   cancelLabel  string        — default "Cancel" (omit for alert-only modals)
 *   variant    'danger'|'warning'|'info'  — controls confirm button colour
 *   onConfirm  () => void
 *   onCancel   () => void      — omit to hide Cancel button (alert mode)
 */
export default function ConfirmModal({
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel  = 'Cancel',
    variant      = 'danger',
    onConfirm,
    onCancel,
}) {
    const confirmStyle = {
        danger:  'bg-red-600 hover:bg-red-500 text-white',
        warning: 'bg-yellow-600 hover:bg-yellow-500 text-white',
        info:    'bg-blue-600 hover:bg-blue-500 text-white',
    }[variant] || 'bg-red-600 hover:bg-red-500 text-white';

    const iconBg = {
        danger:  'bg-red-500/15',
        warning: 'bg-yellow-500/15',
        info:    'bg-blue-500/15',
    }[variant];

    const icon = {
        danger: (
            <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
        ),
        warning: (
            <svg className="w-5 h-5 text-yellow-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        ),
        info: (
            <svg className="w-5 h-5 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
    }[variant];

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onKeyDown={e => { if (e.key === 'Escape' && onCancel) onCancel(); }}
            tabIndex={-1}
        >
            <div className="w-full max-w-sm bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden">
                <div className="flex items-start gap-4 px-6 pt-6 pb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                        {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-white font-semibold text-base leading-snug">{title}</h3>
                        {message && (
                            <p className="text-gray-400 text-sm mt-1.5 leading-relaxed">{message}</p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-800 justify-end">
                    {onCancel && (
                        <button
                            autoFocus
                            onClick={onCancel}
                            className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-xl hover:bg-gray-800 transition"
                        >
                            {cancelLabel}
                        </button>
                    )}
                    <button
                        onClick={onConfirm}
                        className={`px-5 py-2 text-sm font-semibold rounded-xl transition ${confirmStyle}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
