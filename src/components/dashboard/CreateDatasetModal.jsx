import React, { useState, useRef, useEffect } from 'react';

const CATEGORIES = ['Manual', 'Excel', 'CSV', 'Research', 'Operations', 'Finance', 'HR', 'Other'];

/**
 * CreateDatasetModal
 *
 * Two-step modal:
 *   Step 1 — Name + category + define columns
 *   Step 2 — Add initial rows (optional, can skip)
 *
 * Props
 * ─────
 * onSave({ name, category, headers, rows }) async fn
 * onClose()
 */
export default function CreateDatasetModal({ onSave, onClose }) {
    const [step, setStep] = useState(1);

    // Step 1 state
    const [name, setName] = useState('');
    const [category, setCategory] = useState('Manual');
    const [columns, setColumns] = useState(['', '']);  // raw display names
    const [colError, setColError] = useState('');
    const nameRef = useRef(null);

    // Step 2 state
    const [rows, setRows] = useState([]);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    useEffect(() => { nameRef.current?.focus(); }, []);

    // ── Step 1 helpers ──────────────────────────────────────────────────────
    const validColumns = columns.map(c => c.trim()).filter(Boolean);

    const updateColumn = (idx, val) => {
        setColumns(prev => { const n = [...prev]; n[idx] = val; return n; });
        setColError('');
    };

    const addColumn = () => setColumns(prev => [...prev, '']);

    const removeColumn = (idx) => {
        setColumns(prev => prev.filter((_, i) => i !== idx));
    };

    const goToStep2 = () => {
        if (!name.trim()) { setColError('Please give your dataset a name.'); return; }
        if (validColumns.length === 0) { setColError('Add at least one column name.'); return; }
        const dupes = validColumns.filter((c, i) => validColumns.indexOf(c) !== i);
        if (dupes.length) { setColError(`Duplicate column names: ${dupes.join(', ')}`); return; }
        setColError('');
        // Initialise rows grid with one empty row
        const emptyRow = () => Object.fromEntries(validColumns.map(c => [c, '']));
        setRows([emptyRow()]);
        setStep(2);
    };

    // ── Step 2 helpers ──────────────────────────────────────────────────────
    const emptyRow = () => Object.fromEntries(validColumns.map(c => [c, '']));

    const updateCell = (rowIdx, col, val) => {
        setRows(prev => {
            const next = [...prev];
            next[rowIdx] = { ...next[rowIdx], [col]: val };
            return next;
        });
    };

    const addRow = () => setRows(prev => [...prev, emptyRow()]);
    const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx));

    const handleSave = async (skipRows = false) => {
        const finalRows = skipRows
            ? []
            : rows.filter(r => Object.values(r).some(v => v.trim() !== ''));
        setSaving(true);
        setSaveError('');
        try {
            await onSave({ name: name.trim(), category, headers: validColumns, rows: finalRows });
        } catch (e) {
            setSaveError(e.message);
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-14"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="w-full max-w-2xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden mx-4">

                {/* ── Modal header ── */}
                <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                            {[1, 2].map(s => (
                                <React.Fragment key={s}>
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition ${step >= s ? 'bg-orange-500 text-white' : 'bg-gray-800 text-gray-500 border border-gray-700'}`}>
                                        {s}
                                    </div>
                                    {s < 2 && <div className={`w-6 h-px ${step > s ? 'bg-orange-500' : 'bg-gray-700'}`} />}
                                </React.Fragment>
                            ))}
                        </div>
                        <h2 className="text-white font-bold text-base">
                            {step === 1 ? 'Define Your Dataset' : 'Add Initial Rows'}
                        </h2>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* ── Step 1: name + columns ── */}
                {step === 1 && (
                    <>
                        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
                            {/* Name + category */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-gray-400 text-xs font-semibold mb-1.5 uppercase tracking-wide">Dataset Name *</label>
                                    <input
                                        ref={nameRef}
                                        type="text"
                                        value={name}
                                        onChange={e => { setName(e.target.value); setColError(''); }}
                                        onKeyDown={e => { if (e.key === 'Enter') goToStep2(); }}
                                        placeholder="e.g. Employee Records 2024"
                                        className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder-gray-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-gray-400 text-xs font-semibold mb-1.5 uppercase tracking-wide">Category</label>
                                    <select
                                        value={category}
                                        onChange={e => setCategory(e.target.value)}
                                        className="w-full bg-gray-800 border border-gray-700 text-gray-300 text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
                                    >
                                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Column definition */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-gray-400 text-xs font-semibold uppercase tracking-wide">Columns *</label>
                                    <span className="text-gray-600 text-xs">{validColumns.length} defined</span>
                                </div>
                                <div className="flex flex-col gap-2">
                                    {columns.map((col, idx) => (
                                        <div key={idx} className="flex items-center gap-2">
                                            <span className="text-gray-600 text-xs w-5 text-right shrink-0">{idx + 1}</span>
                                            <input
                                                type="text"
                                                value={col}
                                                onChange={e => updateColumn(idx, e.target.value)}
                                                onKeyDown={e => {
                                                    if (e.key === 'Enter') { e.preventDefault(); addColumn(); }
                                                }}
                                                placeholder={`Column ${idx + 1} name…`}
                                                className="flex-1 bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder-gray-600"
                                            />
                                            {columns.length > 1 && (
                                                <button
                                                    onClick={() => removeColumn(idx)}
                                                    className="text-gray-600 hover:text-red-400 transition shrink-0"
                                                    title="Remove column"
                                                >
                                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <button
                                    onClick={addColumn}
                                    className="mt-3 flex items-center gap-1.5 text-sm text-gray-500 hover:text-orange-400 transition"
                                >
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                                    </svg>
                                    Add column
                                </button>
                            </div>

                            {colError && <p className="text-red-400 text-xs">{colError}</p>}
                        </div>

                        <div className="shrink-0 px-6 py-4 border-t border-gray-800 flex items-center justify-end gap-2">
                            <button onClick={onClose} className="text-gray-400 hover:text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 transition">
                                Cancel
                            </button>
                            <button
                                onClick={goToStep2}
                                className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-5 py-2 rounded-lg transition"
                            >
                                Next: Add Rows →
                            </button>
                        </div>
                    </>
                )}

                {/* ── Step 2: add rows ── */}
                {step === 2 && (
                    <>
                        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-6">
                            <p className="text-gray-500 text-sm">
                                Add some starting data to <span className="text-white font-semibold">{name}</span>.
                                You can always add more rows later from the file viewer.
                            </p>

                            {rows.map((row, rowIdx) => (
                                <div key={rowIdx}>
                                    {rows.length > 1 && (
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wide">Row {rowIdx + 1}</span>
                                            <button onClick={() => removeRow(rowIdx)} className="text-xs text-gray-500 hover:text-red-400 transition">Remove</button>
                                        </div>
                                    )}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {validColumns.map((col, colIdx) => (
                                            <div key={col}>
                                                <label className="block text-orange-300 text-xs font-semibold mb-1 uppercase tracking-wide truncate">{col}</label>
                                                <input
                                                    type="text"
                                                    value={row[col] || ''}
                                                    onChange={e => updateCell(rowIdx, col, e.target.value)}
                                                    placeholder={`Enter ${col}…`}
                                                    className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder-gray-600"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    {rows.length > 1 && rowIdx < rows.length - 1 && (
                                        <div className="mt-5 border-b border-gray-800" />
                                    )}
                                </div>
                            ))}

                            <button
                                onClick={addRow}
                                className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-400 transition self-start"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                                </svg>
                                Add another row
                            </button>

                            {saveError && <p className="text-red-400 text-xs">{saveError}</p>}
                        </div>

                        <div className="shrink-0 px-6 py-4 border-t border-gray-800 flex items-center justify-between gap-2">
                            <button
                                onClick={() => setStep(1)}
                                className="text-gray-400 hover:text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 transition"
                            >
                                ← Back
                            </button>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleSave(true)}
                                    disabled={saving}
                                    className="text-gray-400 hover:text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 border border-gray-700 hover:border-gray-600 transition"
                                >
                                    Skip, create empty
                                </button>
                                <button
                                    onClick={() => handleSave(false)}
                                    disabled={saving}
                                    className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition flex items-center gap-2"
                                >
                                    {saving ? (
                                        <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Creating…</>
                                    ) : 'Create Dataset'}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
