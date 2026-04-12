/**
 * ReportSetup.jsx
 *
 * Step 1 of the Generate Report flow.
 * User picks a file and which columns to include, then clicks Generate.
 */
import React, { useState, useEffect } from 'react';
import { authFetch, getErrorMessage } from '../../../../lib/api';
import { buildReport } from './reportLogic';

function ColToggle({ col, active, onToggle }) {
    return (
        <button
            onClick={onToggle}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition select-none ${
                active
                    ? 'bg-orange-500/15 border-orange-500/40 text-orange-200'
                    : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-300'
            }`}
        >
            <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                active ? 'bg-orange-500 border-orange-500' : 'border-gray-600'
            }`}>
                {active && (
                    <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                )}
            </span>
            <span className="truncate max-w-[140px] font-medium" title={col}>{col}</span>
        </button>
    );
}

/**
 * ReportSetup
 *
 * Props
 * ─────
 * onBack()
 * onGenerate(upload, selectedCols, report)
 */
export default function ReportSetup({ onBack, onGenerate }) {
    const [uploads,        setUploads]       = useState([]);
    const [uploadsLoading, setUploadsLoading] = useState(true);
    const [selectedUpload, setSelectedUpload] = useState(null);
    const [selectedCols,   setSelectedCols]   = useState([]);
    const [generating,     setGenerating]     = useState(false);
    const [error,          setError]          = useState('');

    useEffect(() => {
        (async () => {
            try {
                const res  = await authFetch('/api/uploads?page=1&page_size=200');
                const json = await res.json();
                setUploads(json.data?.items ?? []);
            } catch (err) { setError(getErrorMessage(err)); }
            finally { setUploadsLoading(false); }
        })();
    }, []);

    const selectUpload = (u) => {
        setSelectedUpload(u);
        setSelectedCols(u.headers ?? []);
        setError('');
    };

    const toggleCol = (col) =>
        setSelectedCols(prev => prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]);

    const headers = selectedUpload?.headers ?? [];

    const handleGenerate = async () => {
        if (!selectedUpload || selectedCols.length === 0) return;
        setGenerating(true);
        setError('');
        try {
            const total   = selectedUpload.row_count ?? 0;
            const res     = await authFetch(`/api/uploads/${selectedUpload.id}/rows?page=1&page_size=${Math.max(total, 100)}`);
            const json    = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to load rows');

            const rows    = json.data?.rows ?? [];
            const colTypes = selectedUpload.meta?.column_types ?? {};
            const report  = buildReport(rows, selectedCols, colTypes);
            onGenerate(selectedUpload, selectedCols, report);
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Page header */}
            <div className="shrink-0 px-6 py-5 border-b border-gray-800 flex items-center gap-3">
                <button onClick={onBack} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1.5">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    Use Cases
                </button>
                <span className="text-gray-700">/</span>
                <div>
                    <h2 className="text-lg font-bold text-white">Generate Report — Setup</h2>
                    <p className="text-gray-500 text-xs mt-0.5">Select a file and columns, then generate your report.</p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="max-w-2xl flex flex-col gap-8">

                    {/* Step 1: Pick file */}
                    <section>
                        <StepHeader n={1} title="Select Data File" subtitle="Choose which upload to generate a report for." />
                        {uploadsLoading ? (
                            <div className="flex items-center gap-2 text-gray-500 text-sm py-4">
                                <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                                Loading uploads…
                            </div>
                        ) : uploads.length === 0 ? (
                            <p className="text-gray-600 text-sm py-4">No uploads found. Upload a file first.</p>
                        ) : (
                            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                                {uploads.map(u => (
                                    <button
                                        key={u.id}
                                        onClick={() => selectUpload(u)}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition ${
                                            selectedUpload?.id === u.id
                                                ? 'bg-orange-500/15 border-orange-500/50 text-white'
                                                : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:border-gray-600 hover:bg-gray-800'
                                        }`}
                                    >
                                        <div className={`w-2 h-2 rounded-full shrink-0 ${selectedUpload?.id === u.id ? 'bg-orange-400' : 'bg-gray-600'}`} />
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-sm truncate">{u.filename}</p>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                {u.sheet_name} · {(u.row_count ?? 0).toLocaleString()} rows · {(u.headers ?? []).length} cols
                                            </p>
                                        </div>
                                        {selectedUpload?.id === u.id && (
                                            <svg className="w-4 h-4 text-orange-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Step 2: Pick columns */}
                    <section className={!selectedUpload ? 'opacity-40 pointer-events-none' : ''}>
                        <StepHeader n={2} title="Select Columns to Include" subtitle="Only the chosen columns will appear in the report." />
                        {headers.length === 0 ? (
                            <p className="text-gray-600 text-sm">Select a file above to see its columns.</p>
                        ) : (
                            <>
                                <div className="flex items-center gap-3 mb-3">
                                    <span className="text-xs text-gray-500">{selectedCols.length} of {headers.length} selected</span>
                                    <button onClick={() => setSelectedCols(headers)} className="text-xs text-orange-400 hover:text-orange-300 transition">Select all</button>
                                    {selectedCols.length > 0 && (
                                        <button onClick={() => setSelectedCols([])} className="text-xs text-gray-500 hover:text-gray-300 transition">Clear</button>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {headers.map(col => (
                                        <ColToggle
                                            key={col}
                                            col={col}
                                            active={selectedCols.includes(col)}
                                            onToggle={() => toggleCol(col)}
                                        />
                                    ))}
                                </div>
                            </>
                        )}
                    </section>

                    {error && (
                        <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-3 text-red-300 text-sm">{error}</div>
                    )}

                    <div className="flex items-center gap-3 pb-6">
                        <button
                            onClick={handleGenerate}
                            disabled={!selectedUpload || selectedCols.length === 0 || generating}
                            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 px-6 rounded-xl transition shadow-lg shadow-orange-500/20"
                        >
                            {generating ? (
                                <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Generating…</>
                            ) : (
                                <><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> Generate Report</>
                            )}
                        </button>
                        {!selectedUpload && <p className="text-xs text-gray-600">Select a file to continue.</p>}
                        {selectedUpload && selectedCols.length === 0 && <p className="text-xs text-gray-600">Select at least one column.</p>}
                    </div>

                </div>
            </div>
        </div>
    );
}

function StepHeader({ n, title, subtitle }) {
    return (
        <div className="flex items-start gap-3 mb-4">
            <span className="w-6 h-6 rounded-full bg-orange-600 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">{n}</span>
            <div>
                <p className="text-white font-semibold text-sm">{title}</p>
                {subtitle && <p className="text-gray-500 text-xs mt-0.5">{subtitle}</p>}
            </div>
        </div>
    );
}
