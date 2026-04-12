import React, { useState, useRef, useEffect } from 'react';

/**
 * AddRowModal
 *
 * A modal for adding one or more rows to an existing upload.
 *
 * Props
 * ─────
 * headers    string[]               Column names
 * onSave(rows) async fn             Called with array of row objects
 * onClose()                         Dismiss
 */
export default function AddRowModal({ headers, onSave, onClose }) {
    const emptyRow = () => Object.fromEntries(headers.map(h => [h, '']));

    const [rows, setRows] = useState([emptyRow()]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const firstInputRef = useRef(null);

    useEffect(() => {
        firstInputRef.current?.focus();
    }, []);

    const updateCell = (rowIdx, col, val) => {
        setRows(prev => {
            const next = [...prev];
            next[rowIdx] = { ...next[rowIdx], [col]: val };
            return next;
        });
    };

    const addAnotherRow = () => setRows(prev => [...prev, emptyRow()]);
    const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx));

    const handleSave = async () => {
        // Strip completely empty rows
        const nonEmpty = rows.filter(r => Object.values(r).some(v => v.trim() !== ''));
        if (nonEmpty.length === 0) {
            setError('Please fill in at least one field before saving.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await onSave(nonEmpty);
        } catch (e) {
            setError(e.message);
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-16"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="w-full max-w-2xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden mx-4">

                {/* Header */}
                <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                    <div>
                        <h2 className="text-white font-bold text-base">Add New Row{rows.length > 1 ? 's' : ''}</h2>
                        <p className="text-gray-500 text-xs mt-0.5">Fill in values for each column. Leave fields blank to store empty.</p>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-6">
                    {rows.map((row, rowIdx) => (
                        <div key={rowIdx} className="relative">
                            {rows.length > 1 && (
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs text-gray-500 font-semibold uppercase tracking-wide">Row {rowIdx + 1}</span>
                                    <button
                                        onClick={() => removeRow(rowIdx)}
                                        className="text-xs text-gray-500 hover:text-red-400 transition"
                                    >
                                        Remove
                                    </button>
                                </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {headers.map((col, colIdx) => (
                                    <div key={col}>
                                        <label className="block text-orange-300 text-xs font-semibold mb-1 uppercase tracking-wide truncate">
                                            {col}
                                        </label>
                                        <input
                                            ref={rowIdx === 0 && colIdx === 0 ? firstInputRef : null}
                                            type="text"
                                            value={row[col]}
                                            onChange={(e) => updateCell(rowIdx, col, e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && e.ctrlKey) handleSave();
                                            }}
                                            placeholder={`Enter ${col}…`}
                                            className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 placeholder-gray-600"
                                        />
                                    </div>
                                ))}
                            </div>
                            {rows.length > 1 && rowIdx < rows.length - 1 && (
                                <div className="mt-6 border-b border-gray-800" />
                            )}
                        </div>
                    ))}

                    {/* Add another row */}
                    <button
                        onClick={addAnotherRow}
                        className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-400 transition self-start"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Add another row
                    </button>
                </div>

                {/* Footer */}
                <div className="shrink-0 px-6 py-4 border-t border-gray-800 flex items-center justify-between gap-3">
                    {error ? (
                        <p className="text-red-400 text-xs flex-1">{error}</p>
                    ) : (
                        <p className="text-gray-600 text-xs">
                            Ctrl+Enter to save · {rows.length} row{rows.length !== 1 ? 's' : ''} ready
                        </p>
                    )}
                    <div className="flex items-center gap-2 shrink-0">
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
                                <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</>
                            ) : (
                                `Save ${rows.length > 1 ? `${rows.length} Rows` : 'Row'}`
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
