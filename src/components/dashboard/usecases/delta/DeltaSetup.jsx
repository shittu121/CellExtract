import React, { useState, useEffect, useCallback } from 'react';
import { authFetch, getErrorMessage } from '../../../../lib/api';

/**
 * DeltaSetup
 * Step 1 of the Delta Report: pick Base upload, Comparison upload,
 * and the key column(s) used to match rows.
 *
 * Props:
 *   onRun ({ baseUpload, compareUpload, keyColumns, baseRows, compareRows }) => void
 */
export default function DeltaSetup({ onRun }) {
    const [uploads, setUploads]       = useState([]);
    const [loading, setLoading]       = useState(true);
    const [error, setError]           = useState('');
    const [baseId, setBaseId]         = useState('');
    const [compareId, setCompareId]   = useState('');
    const [keyColumns, setKeyColumns] = useState([]);
    const [running, setRunning]       = useState(false);
    const [runError, setRunError]     = useState('');

    // Fetch all uploads for the picker
    const fetchUploads = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res  = await authFetch('/api/uploads?page=1&page_size=200');
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to load uploads');
            setUploads(json.data.items || []);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchUploads(); }, [fetchUploads]);

    const baseUpload    = uploads.find(u => String(u.id) === String(baseId));
    const compareUpload = uploads.find(u => String(u.id) === String(compareId));

    // Shared columns between the two selected uploads
    const baseHeaders    = baseUpload?.headers    || [];
    const compareHeaders = compareUpload?.headers || [];
    const sharedHeaders  = baseHeaders.filter(h => compareHeaders.includes(h));

    // Reset key selection when uploads change
    useEffect(() => { setKeyColumns([]); }, [baseId, compareId]);

    const toggleKey = (col) => {
        setKeyColumns(prev =>
            prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
        );
    };

    const fetchRows = async (uploadId) => {
        const res  = await authFetch(`/api/uploads/${uploadId}/rows?page=1&page_size=10000`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to fetch rows');
        return json.data.rows || [];
    };

    const handleRun = async () => {
        if (!baseId || !compareId || keyColumns.length === 0) return;
        setRunning(true);
        setRunError('');
        try {
            const [baseRows, compareRows] = await Promise.all([
                fetchRows(baseId),
                fetchRows(compareId),
            ]);
            onRun({ baseUpload, compareUpload, keyColumns, baseRows, compareRows });
        } catch (err) {
            setRunError(getErrorMessage(err));
        } finally {
            setRunning(false);
        }
    };

    const canRun = baseId && compareId && baseId !== compareId && keyColumns.length > 0;

    return (
        <div className="flex flex-col h-full overflow-y-auto px-8 py-8 max-w-3xl mx-auto w-full">
            <div className="mb-6">
                <h2 className="text-xl font-bold text-white mb-1">Change / Delta Report</h2>
                <p className="text-gray-400 text-sm">Compare two versions of the same dataset to see exactly what was added, removed, or changed.</p>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : error ? (
                <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 text-red-300 text-sm">{error}</div>
            ) : uploads.length < 2 ? (
                <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 text-center">
                    <p className="text-gray-300 font-semibold mb-1">You need at least 2 uploads</p>
                    <p className="text-gray-500 text-sm">Upload two versions of the same dataset (e.g. January data and February data) to compare them.</p>
                </div>
            ) : (
                <div className="space-y-6">

                    {/* Pick Base */}
                    <div>
                        <label className="block text-gray-300 text-sm font-semibold mb-2">
                            1. Base (Original) Upload
                            <span className="text-gray-500 font-normal ml-1">— the "before" version</span>
                        </label>
                        <select
                            value={baseId}
                            onChange={e => setBaseId(e.target.value)}
                            className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                        >
                            <option value="">— Select base upload —</option>
                            {uploads.map(u => (
                                <option key={u.id} value={u.id} disabled={String(u.id) === String(compareId)}>
                                    {u.filename}{u.sheet_name && u.sheet_name !== u.filename ? ` · ${u.sheet_name}` : ''} ({u.row_count} rows)
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Pick Compare */}
                    <div>
                        <label className="block text-gray-300 text-sm font-semibold mb-2">
                            2. Comparison (New) Upload
                            <span className="text-gray-500 font-normal ml-1">— the "after" version</span>
                        </label>
                        <select
                            value={compareId}
                            onChange={e => setCompareId(e.target.value)}
                            className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                        >
                            <option value="">— Select comparison upload —</option>
                            {uploads.map(u => (
                                <option key={u.id} value={u.id} disabled={String(u.id) === String(baseId)}>
                                    {u.filename}{u.sheet_name && u.sheet_name !== u.filename ? ` · ${u.sheet_name}` : ''} ({u.row_count} rows)
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Shared columns / key selection */}
                    {baseId && compareId && baseId !== compareId && (
                        <div>
                            <label className="block text-gray-300 text-sm font-semibold mb-1">
                                3. Key Column(s) — used to match rows between files
                            </label>
                            {sharedHeaders.length === 0 ? (
                                <div className="bg-yellow-900/30 border border-yellow-700/50 rounded-xl px-4 py-3 text-yellow-300 text-sm">
                                    These two uploads have no column names in common. They may be incompatible datasets.
                                </div>
                            ) : (
                                <>
                                    <p className="text-gray-500 text-xs mb-3">Select one or more columns that uniquely identify each row (e.g. Employee_ID, Item_Code).</p>
                                    <div className="flex flex-wrap gap-2">
                                        {sharedHeaders.map(col => (
                                            <button
                                                key={col}
                                                onClick={() => toggleKey(col)}
                                                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                                                    keyColumns.includes(col)
                                                        ? 'bg-teal-500/20 border-teal-500/60 text-teal-300'
                                                        : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500'
                                                }`}
                                            >
                                                {keyColumns.includes(col) && (
                                                    <span className="mr-1 text-teal-400">✓</span>
                                                )}
                                                {col}
                                            </button>
                                        ))}
                                    </div>
                                    {keyColumns.length > 0 && (
                                        <p className="text-teal-400 text-xs mt-2">
                                            Key: {keyColumns.join(' + ')}
                                        </p>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {runError && (
                        <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-3 text-red-300 text-sm">{runError}</div>
                    )}

                    <button
                        onClick={handleRun}
                        disabled={!canRun || running}
                        className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition"
                    >
                        {running ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Running comparison…
                            </>
                        ) : (
                            <>
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                Run Comparison →
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}
