import React, { useState, useEffect } from 'react';
import { METRIC_TYPES, FILTER_OPERATORS, computeSummaryTable } from './summaryLogic';

let _rid = 1;
const ruid = () => String(_rid++);

const DEFAULT_METRIC = () => ({
    id: ruid(),
    label: '',
    type: 'count_all',
    col: '',
    op: '>=',
    val: '',
});

/**
 * SummaryTableBuilder
 * A guided modal for building a computed summary table.
 * Users pick metrics in plain English — no formulas needed.
 *
 * Props:
 *   uploads      upload[]
 *   uploadsData  { [alias]: { headers, rows } }
 *   onRequestLoad (upload) => void
 *   onInsert     (summaryBlock) => void
 *   onClose      () => void
 */
export default function SummaryTableBuilder({ uploads, uploadsData, onRequestLoad, onInsert, onClose }) {
    const [step, setStep] = useState(0);                           // 0 = pick file, 1 = build, 2 = preview
    const [selectedUpload, setSelectedUpload] = useState(null);
    const [tableTitle, setTableTitle] = useState('Summary');
    const [metrics, setMetrics] = useState([DEFAULT_METRIC()]);

    const alias = selectedUpload?.filename.replace(/\.[^.]+$/, '');
    const docData = alias ? uploadsData[alias] : null;
    const headers = docData?.headers || selectedUpload?.headers || [];
    const rows = docData?.rows || [];

    // Load rows when file selected
    useEffect(() => {
        if (selectedUpload && !docData) onRequestLoad(selectedUpload);
    }, [selectedUpload]);

    // Auto-set first column for new metrics
    const addMetric = () => {
        const m = DEFAULT_METRIC();
        m.col = headers[0] || '';
        setMetrics(prev => [...prev, m]);
    };

    const updateMetric = (id, patch) => setMetrics(prev => prev.map(m => m.id === id ? { ...m, ...patch } : m));
    const removeMetric = (id) => setMetrics(prev => prev.length > 1 ? prev.filter(m => m.id !== id) : prev);

    // Live computed results
    const computed = step === 2 ? computeSummaryTable(rows, metrics) : [];

    const handleInsert = () => {
        onInsert({
            type: 'summary',
            upload: selectedUpload,
            alias,
            tableTitle,
            metrics,
            rows,           // snapshot of rows at insert time
            headers,
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl">

                {/* Header */}
                <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-white">Insert Summary Table</h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                            {['Step 1 — Pick a file', 'Step 2 — Choose what to calculate', 'Step 3 — Preview & insert'][step]}
                        </p>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </div>

                {/* Step dots */}
                <div className="shrink-0 flex items-center gap-3 px-6 py-3">
                    {['Pick file', 'Build metrics', 'Preview'].map((s, i) => (
                        <div key={s} className="flex items-center gap-2">
                            <div className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center border ${i === step ? 'bg-orange-500 border-orange-500 text-white' : i < step ? 'bg-green-600 border-green-600 text-white' : 'border-gray-600 text-gray-500'}`}>
                                {i < step ? '✓' : i + 1}
                            </div>
                            <span className={`text-xs ${i === step ? 'text-white font-medium' : 'text-gray-500'}`}>{s}</span>
                            {i < 2 && <div className="w-8 h-px bg-gray-700" />}
                        </div>
                    ))}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">

                    {/* ── Step 0: Pick file ── */}
                    {step === 0 && (
                        <div className="space-y-3">
                            <p className="text-sm text-gray-400">Which file do you want to summarise?</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {uploads.map(u => (
                                    <button
                                        key={u.id}
                                        onClick={() => setSelectedUpload(u)}
                                        className={`text-left p-4 rounded-xl border transition ${selectedUpload?.id === u.id ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'}`}
                                    >
                                        <p className="text-sm font-semibold text-white truncate">{u.filename}</p>
                                        {u.sheet_name && (
                                            <p className="text-xs text-orange-400/80 mt-0.5">Sheet: {u.sheet_name}</p>
                                        )}
                                        <p className="text-xs text-gray-500 mt-0.5">{u.row_count} rows · {(u.headers || []).length} columns</p>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── Step 1: Build metrics ── */}
                    {step === 1 && (
                        <div className="space-y-4">
                            {/* Table title */}
                            <div>
                                <label className="text-xs text-gray-400 font-medium block mb-1">Table title</label>
                                <input
                                    value={tableTitle}
                                    onChange={e => setTableTitle(e.target.value)}
                                    className="bg-gray-800 border border-gray-600 text-white text-sm rounded-lg px-3 py-2 w-full focus:outline-none focus:ring-1 focus:ring-orange-500"
                                />
                            </div>

                            {/* Metric rows */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm text-gray-300 font-medium">Rows in your summary table</p>
                                    {!docData && (
                                        <span className="text-xs text-yellow-400 animate-pulse">Loading rows…</span>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    {metrics.map((m, idx) => {
                                        const mType = METRIC_TYPES.find(t => t.value === m.type);
                                        return (
                                            <div key={m.id} className="bg-gray-800 border border-gray-700 rounded-xl p-3 space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-gray-500 w-5 shrink-0">{idx + 1}.</span>

                                                    {/* Row label */}
                                                    <input
                                                        value={m.label}
                                                        onChange={e => updateMetric(m.id, { label: e.target.value })}
                                                        placeholder="Row label (e.g. Total Passed)"
                                                        className="flex-1 bg-gray-700 border border-gray-600 text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500 min-w-0"
                                                    />

                                                    {/* Delete */}
                                                    <button onClick={() => removeMetric(m.id)} className="text-gray-600 hover:text-red-400 transition shrink-0">
                                                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                                                    </button>
                                                </div>

                                                <div className="flex items-center gap-2 flex-wrap pl-7">
                                                    {/* Metric type */}
                                                    <select
                                                        value={m.type}
                                                        onChange={e => updateMetric(m.id, { type: e.target.value, col: headers[0] || '', op: '>=', val: '' })}
                                                        className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
                                                    >
                                                        {METRIC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                                    </select>

                                                    {/* Column picker */}
                                                    {mType?.needsCol && (
                                                        <select
                                                            value={m.col}
                                                            onChange={e => updateMetric(m.id, { col: e.target.value })}
                                                            className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
                                                        >
                                                            {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                                        </select>
                                                    )}

                                                    {/* Operator + value */}
                                                    {mType?.needsFilter && (
                                                        <>
                                                            <select
                                                                value={m.op}
                                                                onChange={e => updateMetric(m.id, { op: e.target.value })}
                                                                className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
                                                            >
                                                                {FILTER_OPERATORS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                                            </select>
                                                            {!['is_empty','is_not_empty'].includes(m.op) && (
                                                                <input
                                                                    value={m.val}
                                                                    onChange={e => updateMetric(m.id, { val: e.target.value })}
                                                                    placeholder="value"
                                                                    className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg px-2.5 py-1.5 w-24 focus:outline-none focus:ring-1 focus:ring-orange-500"
                                                                />
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <button
                                    onClick={addMetric}
                                    className="mt-3 flex items-center gap-1.5 text-xs text-orange-400 hover:text-orange-300 transition"
                                >
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
                                    Add another row
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ── Step 2: Preview ── */}
                    {step === 2 && (
                        <div className="space-y-4">
                            <p className="text-sm text-gray-400">
                                This is how the summary table will appear in your report.
                                {!docData && <span className="text-yellow-400 ml-2">Still loading rows…</span>}
                            </p>

                            {/* Preview table */}
                            <div className="bg-white rounded-xl border border-gray-300 overflow-hidden">
                                <div className="px-4 py-2 bg-gray-100 border-b border-gray-300">
                                    <p className="text-sm font-bold text-gray-800">{tableTitle}</p>
                                    <p className="text-xs text-gray-500">{selectedUpload?.filename} · {rows.length} rows</p>
                                </div>
                                <table className="w-full text-sm border-collapse">
                                    <thead>
                                        <tr className="bg-gray-50">
                                            <th className="text-left px-4 py-2 font-semibold text-gray-700 border-b border-gray-200">Description</th>
                                            <th className="text-right px-4 py-2 font-semibold text-gray-700 border-b border-gray-200">Value</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {computed.map((row, i) => (
                                            <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                                <td className="px-4 py-2 text-gray-700 border-b border-gray-100">
                                                    {row.label || metrics[i]?.type}
                                                </td>
                                                <td className="px-4 py-2 text-right font-semibold text-gray-900 border-b border-gray-100">
                                                    {docData ? String(row.value) : <span className="text-gray-400 italic">loading…</span>}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shrink-0 px-6 py-4 border-t border-gray-800 flex items-center justify-between">
                    <button
                        onClick={() => step === 0 ? onClose() : setStep(s => s - 1)}
                        className="text-sm text-gray-400 hover:text-white transition px-4 py-2 rounded-lg hover:bg-gray-800"
                    >
                        {step === 0 ? 'Cancel' : '← Back'}
                    </button>
                    {step < 2 ? (
                        <button
                            onClick={() => setStep(s => s + 1)}
                            disabled={step === 0 ? !selectedUpload : metrics.some(m => !m.label.trim())}
                            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-6 py-2 rounded-xl transition disabled:opacity-40"
                        >
                            Next →
                        </button>
                    ) : (
                        <button
                            onClick={handleInsert}
                            disabled={!docData}
                            className="bg-green-600 hover:bg-green-500 text-white text-sm font-semibold px-6 py-2 rounded-xl transition disabled:opacity-40"
                        >
                            Insert into report
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
