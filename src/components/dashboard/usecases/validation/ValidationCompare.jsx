/**
 * ValidationCompare.jsx
 *
 * "Sheet Merge & Compare" feature inside Data Validation.
 *
 * Lets the user pick a second uploaded file and check which records
 * from the current validated dataset exist in that file — and which
 * don't. This is useful for:
 *   • Checking if submitted NINs exist in a master registry
 *   • Finding records that were added or removed between two versions
 *   • Cross-referencing two datasets by a shared key
 *
 * Sub-components
 * ──────────────
 *   FilePickerStep   – select the reference file and its matching columns
 *   CompareResults   – matched / missing breakdown table
 */
import React, { useState, useMemo } from 'react';
import { authFetch, getErrorMessage } from '../../../../lib/api';
import { buildKey } from './validationLogic';
import { formatCellValue } from '../../../../lib/formatCell';

// ── File picker step ──────────────────────────────────────────────────────────

function FilePickerStep({ uploads, selectedId, onSelect, colMap, onColMap, primaryCols, loading, onRun, running, error }) {
    const selected = uploads.find(u => u.id === selectedId);
    const refCols  = selected?.headers ?? [];

    return (
        <div className="flex flex-col gap-6 max-w-xl">
            <div>
                <p className="text-white font-bold text-sm mb-1">Compare Against Another File</p>
                <p className="text-gray-500 text-xs leading-relaxed">
                    Select a reference file. Records from your validated dataset will be
                    checked against it — you'll see which ones match, which are missing,
                    and which are only in the reference.
                </p>
            </div>

            {/* File list */}
            <div className="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1">
                {loading ? (
                    <div className="flex items-center gap-2 text-gray-500 text-sm py-3">
                        <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                        Loading uploads…
                    </div>
                ) : uploads.length === 0 ? (
                    <p className="text-gray-600 text-sm py-3">No other uploads found.</p>
                ) : (
                    uploads.map(u => (
                        <button
                            key={u.id}
                            onClick={() => { onSelect(u.id); onColMap({}); }}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition ${
                                selectedId === u.id
                                    ? 'bg-indigo-500/15 border-indigo-500/50 text-white'
                                    : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:border-gray-600'
                            }`}
                        >
                            <div className={`w-2 h-2 rounded-full shrink-0 ${selectedId === u.id ? 'bg-indigo-400' : 'bg-gray-600'}`} />
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm truncate">{u.filename}</p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {u.sheet_name} · {(u.row_count ?? 0).toLocaleString()} rows · {(u.headers ?? []).length} cols
                                </p>
                            </div>
                        </button>
                    ))
                )}
            </div>

            {/* Column mapping */}
            {selected && (
                <div className="flex flex-col gap-3">
                    <p className="text-gray-400 text-xs font-semibold uppercase tracking-wide">
                        Map columns — which column in the reference matches each of your unique fields?
                    </p>
                    {primaryCols.map(col => (
                        <div key={col} className="flex items-center gap-3">
                            <span className="text-indigo-300 text-sm font-semibold w-32 truncate shrink-0" title={col}>{col}</span>
                            <span className="text-gray-600 text-xs">→</span>
                            <select
                                value={colMap[col] || ''}
                                onChange={e => onColMap(prev => ({ ...prev, [col]: e.target.value }))}
                                className="flex-1 bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="">— select column —</option>
                                {refCols.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    ))}
                </div>
            )}

            {error && (
                <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-3 text-red-300 text-xs">{error}</div>
            )}

            <button
                onClick={onRun}
                disabled={!selected || running || primaryCols.some(c => !colMap[c])}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 px-5 rounded-xl transition w-fit"
            >
                {running ? (
                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Comparing…</>
                ) : (
                    <><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg> Run Compare</>
                )}
            </button>
        </div>
    );
}

// ── Compare results ───────────────────────────────────────────────────────────

function CompareResults({ result, primaryCols, onReset }) {
    const [activeTab, setActiveTab] = useState('matched');

    const tabs = [
        { id: 'matched',  label: 'Matched',            count: result.matched.length,  color: 'text-green-400' },
        { id: 'missing',  label: 'Missing in Reference', count: result.missing.length,  color: 'text-amber-400' },
        { id: 'extra',    label: 'Only in Reference',    count: result.extra.length,    color: 'text-blue-400'  },
    ];

    const activeRows = result[activeTab] ?? [];

    return (
        <div className="flex flex-col gap-4">
            {/* Stats bar */}
            <div className="flex items-center gap-5 flex-wrap">
                {tabs.map(t => (
                    <div key={t.id} className="text-center">
                        <p className={`font-black text-xl ${t.color}`}>{t.count.toLocaleString()}</p>
                        <p className="text-gray-600 text-[10px] mt-0.5">{t.label}</p>
                    </div>
                ))}
                <button onClick={onReset} className="ml-auto text-xs text-gray-500 hover:text-gray-300 transition px-3 py-1.5 rounded-lg hover:bg-gray-800">
                    ← Change File
                </button>
            </div>

            {/* Tab bar */}
            <div className="flex gap-0.5 border-b border-gray-800">
                {tabs.map(t => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`px-4 py-2 text-xs font-semibold rounded-t-lg border border-b-0 transition ${
                            activeTab === t.id
                                ? 'bg-gray-950 border-gray-700 text-white'
                                : 'bg-gray-900 border-transparent text-gray-500 hover:text-gray-300'
                        }`}
                    >
                        {t.label} <span className="ml-1 text-[10px] text-gray-500">({t.count})</span>
                    </button>
                ))}
            </div>

            {/* Rows */}
            <div className="flex flex-col gap-1.5 max-h-96 overflow-y-auto pr-1">
                {activeRows.length === 0 ? (
                    <p className="text-gray-600 text-sm py-4 text-center">No rows in this category.</p>
                ) : activeRows.slice(0, 200).map((row, i) => (
                    <div key={i} className="flex items-center gap-3 bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 flex-wrap">
                        <span className="text-gray-500 text-xs font-mono shrink-0">#{i + 1}</span>
                        {primaryCols.map(col => (
                            <span key={col} className="text-xs text-gray-300">
                                <span className="text-gray-600">{col}: </span>
                                {String(row[col] ?? '—')}
                            </span>
                        ))}
                    </div>
                ))}
                {activeRows.length > 200 && (
                    <p className="text-gray-600 text-xs text-center py-2">Showing first 200 of {activeRows.length.toLocaleString()} rows.</p>
                )}
            </div>
        </div>
    );
}

// ── Main orchestrator ─────────────────────────────────────────────────────────

/**
 * ValidationCompare
 *
 * Props
 * ─────
 * validatedRows   output of runValidation()
 * uniqueCols      string[]  columns used as the primary key
 * allUploads      upload[]  all uploads (for picker; current upload filtered out)
 * currentUploadId number
 */
export default function ValidationCompare({ validatedRows, uniqueCols, allUploads, currentUploadId }) {
    const [selectedId, setSelectedId]   = useState(null);
    const [colMap, setColMap]           = useState({});
    const [running, setRunning]         = useState(false);
    const [error, setError]             = useState('');
    const [result, setResult]           = useState(null);

    const otherUploads = useMemo(
        () => allUploads.filter(u => u.id !== currentUploadId),
        [allUploads, currentUploadId]
    );

    const handleRun = async () => {
        setRunning(true);
        setError('');
        try {
            const sel = otherUploads.find(u => u.id === selectedId);
            const total = sel.row_count ?? 0;
            const res = await authFetch(`/api/uploads/${selectedId}/rows?page=1&page_size=${Math.max(total, 100)}`);
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to load reference file');

            const refRows = json.data?.rows ?? [];

            // Build key sets
            // Primary key: from validatedRows using uniqueCols
            // Reference key: from refRows using the mapped columns
            const refColsForKey = uniqueCols.map(c => colMap[c]);

            const primaryKeyMap = new Map(); // key → primary row
            validatedRows.forEach(row => {
                const key = buildKey(row, uniqueCols);
                if (!primaryKeyMap.has(key)) primaryKeyMap.set(key, row);
            });

            const refKeyMap = new Map(); // key → ref row (using mapped cols)
            refRows.forEach(row => {
                // Build key using the mapped column names
                const fakeRow = {};
                uniqueCols.forEach((pc, i) => { fakeRow[pc] = row[refColsForKey[i]]; });
                const key = buildKey(fakeRow, uniqueCols);
                if (!refKeyMap.has(key)) refKeyMap.set(key, row);
            });

            // Classify
            const matched = [];
            const missing = []; // in primary, NOT in reference

            for (const [key, row] of primaryKeyMap) {
                if (refKeyMap.has(key)) matched.push(row);
                else missing.push(row);
            }

            const extra = []; // in reference, NOT in primary
            for (const [key, row] of refKeyMap) {
                if (!primaryKeyMap.has(key)) {
                    // remap back to uniqueCols for display
                    const displayRow = {};
                    uniqueCols.forEach((pc, i) => { displayRow[pc] = row[refColsForKey[i]]; });
                    extra.push(displayRow);
                }
            }

            setResult({ matched, missing, extra });
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setRunning(false);
        }
    };

    if (result) {
        return (
            <div className="p-6 max-w-3xl">
                <CompareResults result={result} primaryCols={uniqueCols} onReset={() => setResult(null)} />
            </div>
        );
    }

    return (
        <div className="p-6">
            <FilePickerStep
                uploads={otherUploads}
                selectedId={selectedId}
                onSelect={setSelectedId}
                colMap={colMap}
                onColMap={setColMap}
                primaryCols={uniqueCols}
                loading={false}
                onRun={handleRun}
                running={running}
                error={error}
            />
        </div>
    );
}
