import React, { useState, useEffect } from 'react';

const TYPE_OPTIONS = [
    { value: 'text',    label: 'Text',    description: 'Display as-is',              color: 'text-gray-400' },
    { value: 'integer', label: 'Integer', description: 'Whole number (removes .0)',   color: 'text-blue-400' },
    { value: 'decimal', label: 'Decimal', description: 'Floating point number',       color: 'text-cyan-400' },
    { value: 'date',    label: 'Date',    description: 'Format as local date',        color: 'text-purple-400' },
];

const TYPE_BADGE = {
    text:    'bg-gray-800 text-gray-400 border-gray-700',
    integer: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    decimal: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    date:    'bg-purple-500/15 text-purple-300 border-purple-500/30',
};

function TypeBadge({ type }) {
    const t = type || 'text';
    return (
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${TYPE_BADGE[t] || TYPE_BADGE.text}`}>
            {t.toUpperCase()}
        </span>
    );
}

/**
 * ColumnTypesPanel
 *
 * Modal overlay for editing per-column data types.
 *
 * Props
 * ─────
 * headers        string[]                  List of column names
 * columnTypes    {[col]: type}             Current type map
 * onSave(types)  async (types) => void     Called with the full updated types dict
 * onClose()      () => void                Close the panel
 * saving         boolean                   Show saving indicator
 */
export default function ColumnTypesPanel({ headers, columnTypes, onSave, onClose, saving }) {
    const [localTypes, setLocalTypes] = useState(() => {
        const init = {};
        (headers || []).forEach(h => { init[h] = (columnTypes || {})[h] || 'text'; });
        return init;
    });

    // Sync if headers change externally (e.g. after rename)
    useEffect(() => {
        setLocalTypes(prev => {
            const next = {};
            (headers || []).forEach(h => { next[h] = prev[h] || (columnTypes || {})[h] || 'text'; });
            return next;
        });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [headers]);

    const setType = (col, type) => {
        setLocalTypes(prev => ({ ...prev, [col]: type }));
    };

    const setAll = (type) => {
        setLocalTypes(prev => Object.fromEntries(Object.keys(prev).map(k => [k, type])));
    };

    const handleSave = () => {
        onSave(localTypes);
    };

    return (
        /* Backdrop */
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-20"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="w-full max-w-lg bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl flex flex-col max-h-[70vh] overflow-hidden mx-4">

                {/* Header */}
                <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                    <div>
                        <h2 className="text-white font-bold text-base">Column Data Types</h2>
                        <p className="text-gray-500 text-xs mt-0.5">
                            Set the display format for each column. Changes apply immediately without modifying stored data.
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-white transition ml-4 shrink-0"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Bulk-set row */}
                <div className="shrink-0 px-6 py-2.5 bg-gray-900/60 border-b border-gray-800/60 flex items-center gap-2">
                    <span className="text-gray-500 text-xs mr-1">Set all to:</span>
                    {TYPE_OPTIONS.map(opt => (
                        <button
                            key={opt.value}
                            onClick={() => setAll(opt.value)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition"
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                {/* Column list */}
                <div className="flex-1 overflow-y-auto px-6 py-3 flex flex-col gap-1">
                    {headers.map(col => (
                        <div
                            key={col}
                            className="flex items-center gap-3 py-2.5 border-b border-gray-800/50 last:border-b-0"
                        >
                            {/* Column name */}
                            <div className="flex-1 min-w-0">
                                <span className="text-orange-300 text-sm font-semibold truncate block">{col}</span>
                            </div>

                            {/* Current badge */}
                            <TypeBadge type={localTypes[col]} />

                            {/* Type select */}
                            <select
                                value={localTypes[col] || 'text'}
                                onChange={(e) => setType(col, e.target.value)}
                                className="bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500 shrink-0"
                            >
                                {TYPE_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label} — {opt.description}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div className="shrink-0 px-6 py-4 border-t border-gray-800 flex items-center justify-between">
                    <p className="text-gray-600 text-xs">
                        {headers.length} column{headers.length !== 1 ? 's' : ''}
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 transition"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition flex items-center gap-2"
                        >
                            {saving ? (
                                <>
                                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Saving…
                                </>
                            ) : 'Save Types'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export { TypeBadge, TYPE_BADGE };
