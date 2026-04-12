import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { authFetch, getErrorMessage } from '../../lib/api';
import { FileIcon, TrashIcon, EyeIcon, EditIcon, SearchIcon, RefreshIcon } from '../icons';
import ConfirmModal from '../ui/ConfirmModal';

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}

// ── Skeleton card ─────────────────────────────────────────────────────────────
function SkeletonCard() {
    return (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 flex items-center gap-4 animate-pulse">
            <div className="w-10 h-10 bg-gray-700 rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
                <div className="h-3.5 bg-gray-700 rounded w-1/2" />
                <div className="h-2.5 bg-gray-700/60 rounded w-1/3" />
            </div>
            <div className="w-16 h-7 bg-gray-700 rounded-lg shrink-0" />
        </div>
    );
}

export default function UploadsList({ onView, onCreateNew, onLoadSamples }) {
    const [uploads, setUploads]     = useState([]);
    const [loading, setLoading]     = useState(true);
    const [error, setError]         = useState('');
    const [search, setSearch]       = useState('');
    const [page, setPage]           = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [deleting, setDeleting]   = useState(null);

    // ConfirmModal state
    const [confirmState, setConfirmState] = useState(null); // { filename, id }

    const fetchUploads = useCallback(async (p = 1, q = '', attempt = 0) => {
        setLoading(true);
        setError('');
        try {
            const path = q.trim()
                ? `/api/uploads/search?q=${encodeURIComponent(q)}&page=${p}&page_size=10`
                : `/api/uploads?page=${p}&page_size=10`;
            const res  = await authFetch(path);
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to fetch uploads');

            const rawItems = json.data.items || [];
            const grouped  = [];
            const seen     = new Set();
            for (const item of rawItems) {
                if (!seen.has(item.filename)) {
                    seen.add(item.filename);
                    const siblings = rawItems.filter(u => u.filename === item.filename);
                    item._sheetCount = siblings.length;
                    if (siblings.length > 1) {
                        item.row_count = siblings.reduce((sum, s) => sum + (s.row_count || 0), 0);
                    }
                    grouped.push(item);
                }
            }
            setUploads(grouped);
            setTotalPages(json.data.pages || 1);
            setPage(json.data.page || 1);
            setLoading(false);
        } catch (err) {
            // If it's a connection error on the initial load, retry up to 3 times
            // — backend may still be warming up when the dashboard first opens.
            const isNetworkErr = err instanceof TypeError || err.message?.includes('fetch');
            if (isNetworkErr && attempt < 3) {
                setTimeout(() => fetchUploads(p, q, attempt + 1), 1500);
                // keep loading spinner visible during retry; do not call setLoading(false)
            } else {
                setError(getErrorMessage(err));
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => { fetchUploads(1, ''); }, [fetchUploads]);

    const handleSearch = (e) => {
        e.preventDefault();
        fetchUploads(1, search);
    };

    // Ask for confirmation via custom modal (not window.confirm)
    const requestDelete = (filename, id) => {
        setConfirmState({ filename, id });
    };

    const confirmDelete = async () => {
        const { filename, id } = confirmState;
        setConfirmState(null);
        setDeleting(id);
        try {
            const basename   = filename.replace(/\.[^.]+$/, '');
            const searchRes  = await authFetch(`/api/uploads/search?q=${encodeURIComponent(basename)}&page=1&page_size=50`);
            const searchJson = await searchRes.json();
            const siblings   = (searchJson.data?.items || []).filter(u => u.filename === filename);
            const idsToDelete = siblings.length > 0 ? siblings.map(s => s.id) : [id];
            for (const did of idsToDelete) {
                await authFetch(`/api/uploads/${did}`, { method: 'DELETE' });
            }
            fetchUploads(page, search);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setDeleting(null);
        }
    };

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-800 flex items-center justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-xl font-bold text-white">Uploaded Files</h2>
                    <p className="text-gray-400 text-sm mt-0.5">{uploads.length} file(s) on this page</p>
                </div>
                <div className="flex gap-3 items-center">
                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                <SearchIcon />
                            </span>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search filename…"
                                className="pl-9 pr-4 py-2 bg-gray-800 border border-gray-700 text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent w-52 transition"
                            />
                        </div>
                        <button
                            type="submit"
                            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
                        >
                            Search
                        </button>
                    </form>
                    <button
                        onClick={() => { setSearch(''); fetchUploads(1, ''); }}
                        className="text-gray-400 hover:text-white transition p-2 rounded-lg hover:bg-gray-800"
                        title="Refresh"
                    >
                        <RefreshIcon />
                    </button>
                    {onLoadSamples && (
                        <button
                            onClick={() => {
                                const { SAMPLE_DATASETS } = require('../../lib/sampleData');
                                onLoadSamples(SAMPLE_DATASETS);
                            }}
                            className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm font-semibold px-4 py-2 rounded-lg border border-gray-600 transition"
                            title="Load pre-built sample datasets"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                            Samples
                        </button>
                    )}
                    <button
                        onClick={onCreateNew}
                        className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Create Dataset
                    </button>
                </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
                {loading ? (
                    /* Skeleton loading — 5 placeholder cards */
                    <div className="space-y-3">
                        {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                ) : error ? (
                    <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-300 text-sm">{error}</div>
                ) : uploads.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-gray-800 border border-gray-700 flex items-center justify-center mb-4">
                            <svg className="w-8 h-8 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <p className="text-gray-300 font-semibold text-lg">No uploads yet</p>
                        <p className="text-gray-500 text-sm mt-1">
                            Upload a file or{' '}
                            {onLoadSamples && (
                                <button
                                    onClick={() => { const { SAMPLE_DATASETS } = require('../../lib/sampleData'); onLoadSamples(SAMPLE_DATASETS); }}
                                    className="text-orange-400 hover:text-orange-300 font-medium transition"
                                >
                                    load sample data
                                </button>
                            )}
                            {onLoadSamples ? ' to get started.' : 'Click Upload File in the sidebar to get started.'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <AnimatePresence>
                            {uploads.map((upload, idx) => (
                                <motion.div
                                    key={upload.id}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ delay: idx * 0.03 }}
                                    onClick={() => onView(upload)}
                                    className="group bg-gray-800 border border-gray-700 hover:border-orange-500/60 hover:bg-gray-800/80 rounded-xl p-4 flex items-center gap-4 transition-all cursor-pointer"
                                >
                                    {/* Icon */}
                                    <div className="shrink-0 w-10 h-10 bg-orange-500/15 text-orange-400 rounded-lg flex items-center justify-center">
                                        <FileIcon />
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="text-white font-semibold text-sm truncate group-hover:text-orange-300 transition">{upload.filename}</p>
                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-900 border border-gray-700 text-gray-400 font-bold uppercase tracking-wider">
                                                {upload.category || 'Excel'}
                                            </span>
                                        </div>
                                        <div className="flex gap-3 mt-1 flex-wrap">
                                            {upload._sheetCount > 1 ? (
                                                <span className="text-xs bg-orange-500/20 border border-orange-500/30 text-orange-300 px-1.5 py-0.5 rounded font-medium">{upload._sheetCount} Sheets</span>
                                            ) : (
                                                <span className="text-xs text-gray-400">Sheet: <span className="text-gray-300">{upload.sheet_name}</span></span>
                                            )}
                                            <span className="text-xs text-gray-400">Rows: <span className="text-gray-300">{upload.row_count?.toLocaleString()}</span></span>
                                            <span className="text-xs text-gray-400">Cols: <span className="text-gray-300">{(upload.headers || []).length}</span></span>
                                            <span className="text-xs text-gray-400">{formatDate(upload.uploaded_at)}</span>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onView(upload); }}
                                            className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-600 transition"
                                        >
                                            <EyeIcon /> View
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onView(upload); }}
                                            className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                                        >
                                            <EditIcon /> Edit
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); requestDelete(upload.filename, upload.id); }}
                                            disabled={deleting === upload.id}
                                            className="flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600/40 text-red-400 text-xs font-semibold px-3 py-1.5 rounded-lg border border-red-600/30 transition disabled:opacity-50"
                                        >
                                            <TrashIcon /> {deleting === upload.id ? '…' : 'Delete'}
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-800 flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Page {page} of {totalPages}</span>
                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1}
                            onClick={() => fetchUploads(page - 1, search)}
                            className="px-3 py-1.5 text-sm bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                        >
                            Prev
                        </button>
                        <button
                            disabled={page >= totalPages}
                            onClick={() => fetchUploads(page + 1, search)}
                            className="px-3 py-1.5 text-sm bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {/* Delete confirmation modal */}
            {confirmState && (
                <ConfirmModal
                    title={`Delete "${confirmState.filename}"?`}
                    message="This will permanently remove the file and all its sheets. This action cannot be undone."
                    confirmLabel="Delete"
                    variant="danger"
                    onConfirm={confirmDelete}
                    onCancel={() => setConfirmState(null)}
                />
            )}
        </div>
    );
}
