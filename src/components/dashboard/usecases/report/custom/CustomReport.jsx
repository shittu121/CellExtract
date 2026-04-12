import React, { useState, useEffect, useCallback, useRef } from 'react';
import { authFetch, getErrorMessage } from '../../../../../lib/api';
import ReportEditor from './ReportEditor';
import { saveDraft, loadDraft, deleteDraft, listDrafts, timeAgo } from './reportStorage';

/**
 * CustomReport — orchestrator.
 * Fetches upload metadata once, then lazily loads rows per file as the user
 * inserts data blocks. All data is local — works offline after initial auth.
 * Drafts are persisted to localStorage so work is never lost.
 */
export default function CustomReport({ onBack }) {
    const [step, setStep] = useState('setup'); // 'setup' | 'editor'
    const [reportName, setReportName] = useState('');
    const [initialBlocks, setInitialBlocks] = useState(null); // restored draft blocks

    // Upload metadata (id, filename, headers, row_count) — no rows
    const [uploads, setUploads] = useState([]);
    const [loadingMeta, setLoadingMeta] = useState(true);
    const [metaError, setMetaError] = useState('');

    // Lazily loaded row data: { [alias]: { headers, rows } }
    const [uploadsData, setUploadsData] = useState({});
    const [loadingDocs, setLoadingDocs] = useState([]);

    // Saved drafts shown on setup screen
    const [drafts, setDrafts] = useState([]);

    // alias → upload item
    const aliasMap = useRef({});

    useEffect(() => {
        setDrafts(listDrafts());
    }, []);

    useEffect(() => {
        (async () => {
            try {
                const res = await authFetch('/api/uploads?page=1&page_size=200');
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Failed to load uploads');
                const items = json.data?.items || [];
                setUploads(items);
                const map = {};
                for (const u of items) {
                    const alias = u.filename.replace(/\.[^.]+$/, '');
                    map[alias] = u;
                    map[u.filename] = u;
                }
                aliasMap.current = map;
            } catch (e) {
                setMetaError(getErrorMessage(e));
            } finally {
                setLoadingMeta(false);
            }
        })();
    }, []);

    // Called when the editor needs row data for a specific upload
    const handleRequestLoad = useCallback(async (upload) => {
        const alias = upload.filename.replace(/\.[^.]+$/, '');
        if (uploadsData[alias] || loadingDocs.includes(alias)) return;

        setLoadingDocs(prev => [...prev, alias]);
        try {
            const res = await authFetch(`/api/uploads/${upload.id}/rows?page=1&page_size=5000`);
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to load rows');
            setUploadsData(prev => ({
                ...prev,
                [alias]: { headers: upload.headers || [], rows: json.data?.rows || [] },
            }));
        } catch {
            // Will show as empty data in the block — not a fatal error
        } finally {
            setLoadingDocs(prev => prev.filter(d => d !== alias));
        }
    }, [uploadsData, loadingDocs]);

    // Save handler — called by ReportEditor on Ctrl+S and auto-save
    const handleSave = useCallback((blocks) => {
        saveDraft(reportName, blocks);
        setDrafts(listDrafts()); // keep draft list fresh
    }, [reportName]);

    // Open a new report (check for existing draft)
    const openEditor = (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const draft = loadDraft(trimmed);
        setReportName(trimmed);
        setInitialBlocks(draft?.blocks || null);
        setStep('editor');
    };

    // Resume a saved draft directly
    const resumeDraft = (draft) => {
        setReportName(draft.reportName);
        setInitialBlocks(draft.blocks);
        setStep('editor');
    };

    const handleDeleteDraft = (e, draft) => {
        e.stopPropagation();
        deleteDraft(draft.reportName);
        setDrafts(listDrafts());
    };

    // ── Setup screen ──────────────────────────────────────────────────────────

    if (step === 'setup') {
        return (
            <div className="flex flex-col h-full overflow-hidden">
                <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center gap-3">
                    <button onClick={onBack} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1.5">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                        Use Cases
                    </button>
                    <span className="text-gray-700">/</span>
                    <span className="text-gray-400 text-sm">Custom Report</span>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-10">
                    <div className="w-full max-w-xl mx-auto space-y-8">

                        {/* New report */}
                        <div className="space-y-5">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                                    <svg className="w-6 h-6 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-white">Custom Report</h2>
                                    <p className="text-gray-500 text-sm">Write your own report using data from your uploads</p>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Report Title</label>
                                <input
                                    type="text"
                                    value={reportName}
                                    onChange={e => setReportName(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && reportName.trim() && openEditor(reportName)}
                                    placeholder="e.g. Monthly Staff Summary"
                                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    autoFocus
                                />
                                {/* Show if a draft already exists for this name */}
                                {reportName.trim() && loadDraft(reportName.trim()) && (
                                    <p className="text-xs text-yellow-400 mt-1.5 flex items-center gap-1">
                                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20A10 10 0 0012 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z"/></svg>
                                        A saved draft exists for this name — it will be restored when you open it.
                                    </p>
                                )}
                            </div>

                            {/* Available files */}
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                    Files you can use ({uploads.length})
                                </p>
                                {loadingMeta ? (
                                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                                        <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                                        Loading your uploads…
                                    </div>
                                ) : metaError ? (
                                    <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-3 text-red-300 text-sm">{metaError}</div>
                                ) : uploads.length === 0 ? (
                                    <p className="text-gray-600 text-sm">No uploads yet. Upload a file first, then come back.</p>
                                ) : (
                                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                                        {uploads.map(u => (
                                            <div key={u.id} className="flex items-start gap-2 bg-gray-800/60 rounded-lg px-3 py-2 text-xs">
                                                <svg className="w-3.5 h-3.5 text-orange-400 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                <div>
                                                    <p className="text-white font-medium">{u.filename}</p>
                                                    {u.sheet_name && <p className="text-orange-400/80">Sheet: {u.sheet_name}</p>}
                                                    <p className="text-gray-500 mt-0.5">{u.row_count} rows · {(u.headers || []).join(', ').slice(0, 60)}{(u.headers || []).join(', ').length > 60 ? '…' : ''}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={() => openEditor(reportName)}
                                disabled={!reportName.trim()}
                                className="w-full bg-purple-600 hover:bg-purple-500 text-white font-semibold py-3 rounded-xl text-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                {loadDraft(reportName.trim()) ? 'Resume Draft →' : 'Start Writing →'}
                            </button>
                        </div>

                        {/* Saved drafts */}
                        {drafts.length > 0 && (
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Saved Drafts</p>
                                <div className="space-y-2">
                                    {drafts.map(draft => (
                                        <div
                                            key={draft.reportName}
                                            onClick={() => resumeDraft(draft)}
                                            className="flex items-center justify-between bg-gray-800/70 hover:bg-gray-800 border border-gray-700 hover:border-gray-500 rounded-xl px-4 py-3 cursor-pointer transition group"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center shrink-0">
                                                    <svg className="w-4 h-4 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-white truncate">{draft.reportName}</p>
                                                    <p className="text-xs text-gray-500">
                                                        {draft.blocks?.length || 0} block{(draft.blocks?.length || 0) !== 1 ? 's' : ''} · saved {timeAgo(draft.savedAt)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0 ml-3">
                                                <span className="text-xs text-purple-400 group-hover:text-purple-300 transition">Open →</span>
                                                <button
                                                    onClick={(e) => handleDeleteDraft(e, draft)}
                                                    className="text-gray-700 hover:text-red-400 transition p-1 rounded"
                                                    title="Delete draft"
                                                >
                                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // ── Editor screen ─────────────────────────────────────────────────────────

    return (
        <div className="flex flex-col h-full overflow-hidden">
            <div className="shrink-0 px-6 py-3 border-b border-gray-800 flex items-center gap-3">
                <button onClick={() => setStep('setup')} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1.5">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    Reports
                </button>
                <span className="text-gray-700">/</span>
                <svg className="w-4 h-4 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <h2 className="text-sm font-bold text-white truncate">{reportName}</h2>
            </div>

            <div className="flex-1 overflow-hidden">
                <ReportEditor
                    reportName={reportName}
                    uploads={uploads}
                    uploadsData={uploadsData}
                    loadingDocs={loadingDocs}
                    onRequestLoad={handleRequestLoad}
                    initialBlocks={initialBlocks}
                    onSave={handleSave}
                />
            </div>
        </div>
    );
}
