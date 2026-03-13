import React, { useState, useEffect, useCallback } from 'react';
import { authFetch } from '../../lib/api';
import { ChevronLeftIcon } from '../icons';

export default function FileViewer({ upload: initialUpload, onBack }) {
    // Active upload record — starts as the one passed in, changes on sheet switch
    const [activeUpload, setActiveUpload] = useState(initialUpload);

    // Sibling sheet uploads for the same filename
    const [sheetUploads, setSheetUploads] = useState([initialUpload]);
    const [sheetsLoading, setSheetsLoading] = useState(true);

    // Row data for the active upload
    const [headers, setHeaders] = useState([]);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const PAGE_SIZE = 100;

    // ── On mount: search for all uploads with the same filename ────────────────
    useEffect(() => {
        (async () => {
            setSheetsLoading(true);
            try {
                // Use the search endpoint with the base filename (without extension) to find siblings
                const basename = initialUpload.filename.replace(/\.[^.]+$/, '');
                const res = await authFetch(
                    `/api/uploads/search?q=${encodeURIComponent(basename)}&page=1&page_size=50`
                );
                if (res.ok) {
                    const json = await res.json();
                    const items = json.data?.items || [];
                    // Keep only records with exactly the same filename
                    const siblings = items.filter((u) => u.filename === initialUpload.filename);
                    if (siblings.length > 1) {
                        // Sort by sheet_name for consistent tab order
                        siblings.sort((a, b) => (a.sheet_name || '').localeCompare(b.sheet_name || ''));
                        setSheetUploads(siblings);
                    }
                }
            } catch (_) { /* silently keep the single default */ }
            finally { setSheetsLoading(false); }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialUpload.id]);

    // ── Fetch rows for the active upload ──────────────────────────────────────
    const fetchRows = useCallback(async (p = 1, filterCol = '', filterVal = '') => {
        setLoading(true);
        setError('');
        try {
            let path = `/api/uploads/${activeUpload.id}/rows?page=${p}&page_size=${PAGE_SIZE}`;
            if (filterCol && filterVal) {
                path += `&${encodeURIComponent(filterCol)}=${encodeURIComponent(filterVal)}`;
            }
            const res = await authFetch(path);
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to fetch rows');
            setHeaders(json.data.headers || []);
            setRows(json.data.rows || []);
            setTotal(json.data.total || 0);
            setTotalPages(json.data.pages || 1);
            setPage(json.data.page || 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [activeUpload.id]);

    useEffect(() => {
        fetchRows(1);
        setSearch('');
        setSearchInput('');
    }, [fetchRows]);

    // ── Switch to a different sheet (different upload record) ─────────────────
    const handleSheetSwitch = (sheetUpload) => {
        if (sheetUpload.id === activeUpload.id) return;
        setActiveUpload(sheetUpload);
        setSearch('');
        setSearchInput('');
    };

    const multiSheet = sheetUploads.length > 1;

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-800">
                <div className="flex items-center gap-4 flex-wrap">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm transition"
                    >
                        <ChevronLeftIcon /> Back
                    </button>
                    <div className="flex-1 min-w-0">
                        <h2 className="text-xl font-bold text-white truncate">{activeUpload.filename}</h2>
                        <p className="text-gray-400 text-sm mt-0.5">
                            {total} total row(s)&nbsp;·&nbsp;{headers.length} column(s)
                        </p>
                    </div>
                    {/* Single sheet badge (no tabs) */}
                    {!multiSheet && activeUpload.sheet_name && (
                        <span className="flex-shrink-0 text-xs text-gray-400 bg-gray-700 border border-gray-600 px-3 py-1 rounded-lg">
                            Sheet: <span className="text-orange-300 font-medium">{activeUpload.sheet_name}</span>
                        </span>
                    )}
                </div>

                {/* Sheet tabs — shown when multiple sheets exist for this file */}
                {multiSheet && (
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                        <span className="text-gray-500 text-xs font-medium">Sheet:</span>
                        {sheetsLoading ? (
                            <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                            sheetUploads.map((su) => (
                                <button
                                    key={su.id}
                                    onClick={() => handleSheetSwitch(su)}
                                    className={`px-3 py-1 text-xs rounded-lg font-semibold transition ${activeUpload.id === su.id
                                            ? 'bg-orange-500 text-white'
                                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                        }`}
                                >
                                    {su.sheet_name || su.filename}
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Body */}
            {loading ? (
                <div className="flex-1 flex justify-center items-center">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : error ? (
                <div className="m-6 bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-300 text-sm">{error}</div>
            ) : (
                <div className="flex-1 overflow-hidden flex flex-col">
                    {/* Stats bar */}
                    <div className="px-6 py-3 flex items-center gap-4 bg-gray-900/50 border-b border-gray-800 flex-wrap">
                        <div className="flex gap-4">
                            <div className="text-center">
                                <p className="text-orange-400 font-bold text-lg">{activeUpload.row_count}</p>
                                <p className="text-gray-500 text-xs">Total Rows</p>
                            </div>
                            <div className="w-px bg-gray-700" />
                            <div className="text-center">
                                <p className="text-orange-400 font-bold text-lg">{headers.length}</p>
                                <p className="text-gray-500 text-xs">Columns</p>
                            </div>
                            <div className="w-px bg-gray-700" />
                            <div className="text-center">
                                <p className="text-orange-400 font-bold text-lg">{page}</p>
                                <p className="text-gray-500 text-xs">Current Page</p>
                            </div>
                        </div>

                        {/* Column filter */}
                        <div className="ml-auto flex items-center gap-2">
                            <span className="text-gray-500 text-xs">Filter:</span>
                            <select
                                value={search.split('=')[0] || ''}
                                onChange={(e) => setSearch(prev => `${e.target.value}=${prev.split('=')[1] || ''}`)}
                                className="bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                            >
                                <option value="">— Column —</option>
                                {headers.map(h => <option key={h} value={h}>{h}</option>)}
                            </select>
                            <input
                                type="text"
                                placeholder="Value…"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-lg px-2 py-1.5 w-32 focus:outline-none focus:ring-2 focus:ring-orange-500"
                            />
                            <button
                                onClick={() => {
                                    const col = search.split('=')[0] || '';
                                    if (col && searchInput) fetchRows(1, col, searchInput);
                                    else fetchRows(1);
                                }}
                                className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                            >
                                Apply
                            </button>
                            <button
                                onClick={() => { setSearch(''); setSearchInput(''); fetchRows(1); }}
                                className="text-gray-400 hover:text-white text-xs px-2 py-1.5 rounded-lg hover:bg-gray-700 transition"
                            >
                                Clear
                            </button>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="flex-1 overflow-auto">
                        {rows.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-center">
                                <p className="text-gray-400">No rows match your filter.</p>
                            </div>
                        ) : (
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="sticky top-0 z-10 bg-gray-900 border-b border-gray-700">
                                    <tr>
                                        <th className="px-4 py-3 text-gray-500 text-xs font-semibold border-r border-gray-800 w-12">#</th>
                                        {headers.map((col) => (
                                            <th
                                                key={col}
                                                className="px-4 py-3 text-xs text-orange-300 font-semibold whitespace-nowrap border-r border-gray-800 last:border-r-0 uppercase tracking-wide"
                                            >
                                                {col}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row, idx) => (
                                        <tr
                                            key={idx}
                                            className="border-b border-gray-800/60 hover:bg-gray-800/50 transition-colors"
                                        >
                                            <td className="px-4 py-2.5 text-gray-600 text-xs border-r border-gray-800 font-mono">
                                                {(page - 1) * PAGE_SIZE + idx + 1}
                                            </td>
                                            {headers.map((col) => (
                                                <td
                                                    key={col}
                                                    className="px-4 py-2.5 text-gray-300 border-r border-gray-800 last:border-r-0 max-w-xs"
                                                    title={row[col] != null ? String(row[col]) : ''}
                                                >
                                                    {row[col] != null ? (
                                                        <span className="block truncate">{String(row[col])}</span>
                                                    ) : (
                                                        <span className="text-gray-600 italic text-xs">null</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Pagination */}
                    <div className="px-6 py-3 border-t border-gray-800 flex items-center justify-between bg-gray-900/60">
                        <span className="text-gray-400 text-sm">
                            Showing rows {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
                        </span>
                        <div className="flex gap-2">
                            <button
                                disabled={page <= 1}
                                onClick={() => fetchRows(page - 1)}
                                className="px-3 py-1.5 text-sm bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                            >
                                Prev
                            </button>
                            <span className="px-3 py-1.5 text-sm text-gray-400">
                                {page} / {totalPages}
                            </span>
                            <button
                                disabled={page >= totalPages}
                                onClick={() => fetchRows(page + 1)}
                                className="px-3 py-1.5 text-sm bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
