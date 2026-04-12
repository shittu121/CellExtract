import React, { useState, useEffect } from 'react';
import { authFetch, getErrorMessage } from '../../../../lib/api';
import { runValidation } from './validationLogic';

const DEFAULT_ERROR_MSG = 'This record already exists.';
const MAX_ROWS_WARNING = 10_000;

/** Small checkbox with label */
function ColCheckbox({ col, checked, onChange }) {
    return (
        <label className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition select-none text-sm ${
            checked
                ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-200'
                : 'bg-gray-800/60 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-300'
        }`}>
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="w-3.5 h-3.5 rounded border-gray-600 bg-gray-700 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-gray-900 cursor-pointer"
            />
            <span className="font-medium truncate max-w-[140px]" title={col}>{col}</span>
        </label>
    );
}

/**
 * ValidationSetup
 *
 * Step 1 of the Data Validation flow:
 *   1. Pick an uploaded file
 *   2. Select the columns that define a unique record
 *   3. Write a custom error message (supports {ColumnName} placeholders)
 *   4. Click "Run Validation"
 *
 * Props
 * ─────
 * onBack()
 * onRun(config, validatedRows)
 */
export default function ValidationSetup({ onBack, onRun }) {
    const [uploads, setUploads] = useState([]);
    const [uploadsLoading, setUploadsLoading] = useState(true);

    const [selectedUpload, setSelectedUpload] = useState(null);
    const [uploadSearch, setUploadSearch] = useState('');

    const [uniqueCols, setUniqueCols] = useState([]);
    const [errorMessage, setErrorMessage] = useState(DEFAULT_ERROR_MSG);

    const [running, setRunning] = useState(false);
    const [runError, setRunError] = useState('');

    // ── fetch uploads on mount ────────────────────────────────────────────────
    useEffect(() => {
        (async () => {
            setUploadsLoading(true);
            try {
                const res = await authFetch('/api/uploads?page=1&page_size=200');
                const json = await res.json();
                setUploads(json.data?.items || []);
            } catch (err) { setRunError(getErrorMessage(err)); }
            finally { setUploadsLoading(false); }
        })();
    }, []);

    // ── handlers ──────────────────────────────────────────────────────────────
    const selectUpload = (upload) => {
        setSelectedUpload(upload);
        setUniqueCols([]);
        setRunError('');
        setUploadSearch('');
    };

    const toggleCol = (col) => {
        setUniqueCols(prev =>
            prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
        );
    };

    const selectAllCols = () => setUniqueCols(selectedUpload?.headers ?? []);
    const clearCols = () => setUniqueCols([]);

    const handleRun = async () => {
        if (!selectedUpload || uniqueCols.length === 0) return;
        setRunning(true);
        setRunError('');
        try {
            const total = selectedUpload.row_count ?? 0;
            const pageSize = Math.max(total, 100);
            const res = await authFetch(
                `/api/uploads/${selectedUpload.id}/rows?page=1&page_size=${pageSize}`
            );
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to load rows');

            const rows = json.data?.rows ?? [];
            const validated = runValidation(rows, uniqueCols, errorMessage || DEFAULT_ERROR_MSG);
            onRun(
                { upload: selectedUpload, uniqueCols, errorMessage: errorMessage || DEFAULT_ERROR_MSG },
                validated
            );
        } catch (e) {
            setRunError(getErrorMessage(e));
        } finally {
            setRunning(false);
        }
    };

    // ── filtered upload list ──────────────────────────────────────────────────
    const filteredUploads = uploads.filter(u =>
        !uploadSearch || u.filename.toLowerCase().includes(uploadSearch.toLowerCase())
    );

    const canRun = selectedUpload && uniqueCols.length > 0;
    const headers = selectedUpload?.headers ?? [];
    const isLargeFile = (selectedUpload?.row_count ?? 0) > MAX_ROWS_WARNING;

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* ── Page header ──────────────────────────────────────────────── */}
            <div className="shrink-0 px-6 py-5 border-b border-gray-800 flex items-center gap-3">
                <button onClick={onBack} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1.5">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    Use Cases
                </button>
                <span className="text-gray-700">/</span>
                <div>
                    <h2 className="text-lg font-bold text-white">Data Validation — Setup</h2>
                    <p className="text-gray-500 text-xs mt-0.5">Configure your validation rules, then run.</p>
                </div>
            </div>

            {/* ── Scrollable body ───────────────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="max-w-2xl flex flex-col gap-8">

                    {/* ── Step 1: Pick file ──────────────────────────────────── */}
                    <section>
                        <StepHeader n={1} title="Select Data File" subtitle="Choose which upload to validate." />

                        {/* Search box */}
                        <div className="relative mb-3">
                            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={uploadSearch}
                                onChange={e => setUploadSearch(e.target.value)}
                                placeholder="Search uploads…"
                                className="w-full bg-gray-800 border border-gray-700 text-gray-300 text-sm pl-9 pr-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition placeholder-gray-600"
                            />
                        </div>

                        {uploadsLoading ? (
                            <div className="flex items-center gap-2 text-gray-500 text-sm py-4">
                                <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                                Loading uploads…
                            </div>
                        ) : filteredUploads.length === 0 ? (
                            <p className="text-gray-600 text-sm py-4">No uploads found.</p>
                        ) : (
                            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                                {filteredUploads.map(u => (
                                    <button
                                        key={u.id}
                                        onClick={() => selectUpload(u)}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition ${
                                            selectedUpload?.id === u.id
                                                ? 'bg-indigo-500/15 border-indigo-500/50 text-white'
                                                : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:border-gray-600 hover:bg-gray-800'
                                        }`}
                                    >
                                        <div className={`w-2 h-2 rounded-full shrink-0 ${selectedUpload?.id === u.id ? 'bg-indigo-400' : 'bg-gray-600'}`} />
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-sm truncate">{u.filename}</p>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                Sheet: {u.sheet_name} · {(u.row_count ?? 0).toLocaleString()} rows · {(u.headers ?? []).length} cols
                                            </p>
                                        </div>
                                        {selectedUpload?.id === u.id && (
                                            <svg className="w-4 h-4 text-indigo-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}

                        {isLargeFile && (
                            <p className="mt-2 text-amber-400 text-xs flex items-center gap-1.5">
                                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                                </svg>
                                Large file ({selectedUpload?.row_count?.toLocaleString()} rows) — validation may take a moment.
                            </p>
                        )}
                    </section>

                    {/* ── Step 2: Pick unique columns ────────────────────────── */}
                    <section className={!selectedUpload ? 'opacity-40 pointer-events-none' : ''}>
                        <StepHeader
                            n={2}
                            title="Define Unique Fields"
                            subtitle="Select one or more columns whose combined value must be unique across all rows."
                        />
                        {headers.length === 0 ? (
                            <p className="text-gray-600 text-sm">Select a file above to see its columns.</p>
                        ) : (
                            <>
                                <div className="flex items-center gap-3 mb-3">
                                    <span className="text-xs text-gray-500">{uniqueCols.length} of {headers.length} selected</span>
                                    <button onClick={selectAllCols} className="text-xs text-indigo-400 hover:text-indigo-300 transition">Select all</button>
                                    {uniqueCols.length > 0 && (
                                        <button onClick={clearCols} className="text-xs text-gray-500 hover:text-gray-300 transition">Clear</button>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {headers.map(col => (
                                        <ColCheckbox
                                            key={col}
                                            col={col}
                                            checked={uniqueCols.includes(col)}
                                            onChange={() => toggleCol(col)}
                                        />
                                    ))}
                                </div>
                                {uniqueCols.length > 0 && (
                                    <p className="mt-3 text-xs text-gray-500">
                                        Uniqueness will be enforced on the combination of:&nbsp;
                                        <span className="text-indigo-300 font-medium">{uniqueCols.join(' + ')}</span>
                                    </p>
                                )}
                            </>
                        )}
                    </section>

                    {/* ── Step 3: Error message ──────────────────────────────── */}
                    <section className={!selectedUpload ? 'opacity-40 pointer-events-none' : ''}>
                        <StepHeader
                            n={3}
                            title="Custom Error Message"
                            subtitle={`Written for duplicate rows. Use {ColumnName} to insert the actual value.`}
                        />
                        <textarea
                            rows={3}
                            value={errorMessage}
                            onChange={e => setErrorMessage(e.target.value)}
                            placeholder={DEFAULT_ERROR_MSG}
                            className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition placeholder-gray-600 resize-none"
                        />
                        {uniqueCols.length > 0 && (
                            <p className="mt-1.5 text-xs text-gray-600">
                                Available placeholders:&nbsp;
                                {uniqueCols.map(c => (
                                    <code key={c} className="text-indigo-400 bg-indigo-950/50 rounded px-1 mr-1">{`{${c}}`}</code>
                                ))}
                            </p>
                        )}
                    </section>

                    {/* ── Error + Run button ─────────────────────────────────── */}
                    {runError && (
                        <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-3 text-red-300 text-sm">
                            {runError}
                        </div>
                    )}

                    <div className="flex items-center gap-3 pb-6">
                        <button
                            onClick={handleRun}
                            disabled={!canRun || running}
                            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 px-6 rounded-xl transition shadow-lg shadow-indigo-500/20"
                        >
                            {running ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Running Validation…
                                </>
                            ) : (
                                <>
                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    Run Validation
                                </>
                            )}
                        </button>
                        {!canRun && !running && (
                            <p className="text-xs text-gray-600">
                                {!selectedUpload ? 'Select a file to continue.' : 'Select at least one unique column.'}
                            </p>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}

/** Step number + title header */
function StepHeader({ n, title, subtitle }) {
    return (
        <div className="flex items-start gap-3 mb-4">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                {n}
            </span>
            <div>
                <p className="text-white font-semibold text-sm">{title}</p>
                {subtitle && <p className="text-gray-500 text-xs mt-0.5">{subtitle}</p>}
            </div>
        </div>
    );
}
