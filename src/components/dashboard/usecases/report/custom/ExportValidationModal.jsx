import React from 'react';

/**
 * ExportValidationModal
 * Shown before a Word export if any pre-export checks found issues.
 *
 * Props:
 *   warnings   string[]
 *   errors     string[]
 *   onProceed  () => void  — export anyway
 *   onCancel   () => void  — abort
 */
export default function ExportValidationModal({ warnings, errors, onProceed, onCancel }) {
    const hasErrors   = errors.length > 0;
    const hasWarnings = warnings.length > 0;
    const allClear    = !hasErrors && !hasWarnings;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden">

                {/* Header */}
                <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-800">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        hasErrors ? 'bg-red-500/15' : hasWarnings ? 'bg-yellow-500/15' : 'bg-green-500/15'
                    }`}>
                        {allClear ? (
                            <svg className="w-5 h-5 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                        ) : hasErrors ? (
                            <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        ) : (
                            <svg className="w-5 h-5 text-yellow-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        )}
                    </div>
                    <div>
                        <h3 className="text-white font-semibold">Pre-Export Check</h3>
                        <p className="text-gray-400 text-xs mt-0.5">
                            {allClear
                                ? 'All checks passed — your report is ready to export.'
                                : `Found ${errors.length} error${errors.length !== 1 ? 's' : ''} and ${warnings.length} warning${warnings.length !== 1 ? 's' : ''}.`}
                        </p>
                    </div>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-4 max-h-80 overflow-y-auto">

                    {allClear && (
                        <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3">
                            <svg className="w-4 h-4 text-green-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            <p className="text-green-300 text-sm">No issues found. Click Export to download your report.</p>
                        </div>
                    )}

                    {hasErrors && (
                        <div>
                            <p className="text-red-400 text-xs font-bold uppercase tracking-wider mb-2">Errors ({errors.length})</p>
                            <div className="space-y-1.5">
                                {errors.map((e, i) => (
                                    <div key={i} className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                                        <svg className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                        <p className="text-red-300 text-xs leading-relaxed">{e}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {hasWarnings && (
                        <div>
                            <p className="text-yellow-400 text-xs font-bold uppercase tracking-wider mb-2">Warnings ({warnings.length})</p>
                            <div className="space-y-1.5">
                                {warnings.map((w, i) => (
                                    <div key={i} className="flex items-start gap-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-3 py-2">
                                        <svg className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01" />
                                        </svg>
                                        <p className="text-yellow-200 text-xs leading-relaxed">{w}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-800">
                    <button
                        onClick={onCancel}
                        className="text-gray-400 hover:text-white text-sm font-medium transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onProceed}
                        className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition ${
                            hasErrors
                                ? 'bg-red-600 hover:bg-red-500'
                                : hasWarnings
                                ? 'bg-yellow-600 hover:bg-yellow-500'
                                : 'bg-blue-700 hover:bg-blue-600'
                        }`}
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        {allClear ? 'Export to Word' : hasErrors ? 'Export with Errors' : 'Export Anyway'}
                    </button>
                </div>
            </div>
        </div>
    );
}
