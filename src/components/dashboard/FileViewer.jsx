import React, { useState, useEffect, useCallback } from 'react';
import { authFetch, promoteHeader, updateRow, deleteRow, renameHeader, setColumnTypes as apiSetColumnTypes, deleteColumn, appendRows, getErrorMessage } from '../../lib/api';
import { useToast } from '../../lib/toast';
import { ChevronLeftIcon } from '../icons';
import EditableTable from './EditableTable';
import ColumnTypesPanel from './ColumnTypesPanel';
import AddRowModal from './AddRowModal';

function HeaderModeIcon() {
    return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h8m-8 6h16" />
        </svg>
    );
}

function EditModeIcon() {
    return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
    );
}

export default function FileViewer({ upload: initialUpload, onBack }) {
    const toast = useToast();
    const [activeUpload, setActiveUpload] = useState(initialUpload);
    const [sheetUploads, setSheetUploads] = useState([initialUpload]);
    const [sheetsLoading, setSheetsLoading] = useState(true);

    const [headers, setHeaders] = useState([]);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);

    // Filter state
    const [filterCol, setFilterCol] = useState('');
    const [filterVal, setFilterVal] = useState('');
    const [activeFilter, setActiveFilter] = useState(null); // { col, val } that is currently applied

    // Table mode: 'view' | 'set-header'
    const [tableMode, setTableMode] = useState('view');

    // Column types: { [col]: 'text' | 'integer' | 'decimal' | 'date' }
    const [columnTypes, setColumnTypes] = useState(() => initialUpload?.meta?.column_types || {});
    const [showTypesPanel, setShowTypesPanel] = useState(false);
    const [savingTypes, setSavingTypes] = useState(false);

    // Add row
    const [showAddRow, setShowAddRow] = useState(false);

    const PAGE_SIZE = 100;

    // ── fetch sibling sheets ───────────────────────────────────────────────────
    useEffect(() => {
        (async () => {
            setSheetsLoading(true);
            try {
                const basename = initialUpload.filename.replace(/\.[^.]+$/, '');
                const res = await authFetch(
                    `/api/uploads/search?q=${encodeURIComponent(basename)}&page=1&page_size=50`
                );
                if (res.ok) {
                    const json = await res.json();
                    const siblings = (json.data?.items || []).filter(
                        (u) => u.filename === initialUpload.filename
                    );
                    if (siblings.length > 1) {
                        siblings.sort((a, b) => (a.sheet_name || '').localeCompare(b.sheet_name || ''));
                        setSheetUploads(siblings);
                    }
                }
            } catch (_) { /* keep single default */ }
            finally { setSheetsLoading(false); }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialUpload.id]);

    // ── fetch rows ─────────────────────────────────────────────────────────────
    const fetchRows = useCallback(async (p = 1, col = '', val = '') => {
        setLoading(true);
        setError('');
        try {
            let path = `/api/uploads/${activeUpload.id}/rows?page=${p}&page_size=${PAGE_SIZE}`;
            if (col && val) path += `&${encodeURIComponent(col)}=${encodeURIComponent(val)}`;
            const res = await authFetch(path);
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to fetch rows');
            setHeaders(json.data.headers || []);
            setRows(json.data.rows || []);
            setTotal(json.data.total || 0);
            setTotalPages(json.data.pages || 1);
            setPage(json.data.page || 1);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [activeUpload.id]);

    useEffect(() => {
        fetchRows(1);
        setFilterCol('');
        setFilterVal('');
        setActiveFilter(null);
        setTableMode('view');
        setColumnTypes(activeUpload?.meta?.column_types || {});
    }, [fetchRows]);

    // ── sheet switch ───────────────────────────────────────────────────────────
    const handleSheetSwitch = (su) => {
        if (su.id === activeUpload.id) return;
        setActiveUpload(su);
        setTableMode('view');
    };

    // ── filter ─────────────────────────────────────────────────────────────────
    const applyFilter = () => {
        if (filterCol && filterVal.trim()) {
            setActiveFilter({ col: filterCol, val: filterVal.trim() });
            fetchRows(1, filterCol, filterVal.trim());
        } else {
            clearFilter();
        }
    };

    const clearFilter = () => {
        setFilterCol('');
        setFilterVal('');
        setActiveFilter(null);
        fetchRows(1);
    };

    const multiSheet = sheetUploads.length > 1;

    const handleSaveColumnTypes = async (types) => {
        setSavingTypes(true);
        try {
            await apiSetColumnTypes(activeUpload.id, types);
            setColumnTypes(types);
            setShowTypesPanel(false);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSavingTypes(false);
        }
    };

    return (
        <div className="flex flex-col h-full">

            {/* ── Top header bar ─────────────────────────────────────────────── */}
            <div className="shrink-0 px-6 py-4 border-b border-gray-800 bg-gray-950">
                <div className="flex items-center gap-4 flex-wrap">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm transition"
                    >
                        <ChevronLeftIcon /> Back
                    </button>
                    <div className="flex-1 min-w-0">
                        <h2 className="text-lg font-bold text-white truncate">{activeUpload.filename}</h2>
                        <p className="text-gray-500 text-xs mt-0.5">
                            {loading ? 'Loading…' : `${total.toLocaleString()} row(s) · ${headers.length} column(s)`}
                        </p>
                    </div>
                    {!multiSheet && activeUpload.sheet_name && (
                        <span className="shrink-0 text-xs text-gray-400 bg-gray-800 border border-gray-700 px-3 py-1 rounded-lg">
                            Sheet: <span className="text-orange-300 font-medium">{activeUpload.sheet_name}</span>
                        </span>
                    )}
                </div>

                {/* Sheet tabs */}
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
                                    className={`px-3 py-1 text-xs rounded-lg font-semibold transition ${
                                        activeUpload.id === su.id
                                            ? 'bg-orange-500 text-white'
                                            : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                                    }`}
                                >
                                    {su.sheet_name || su.filename}
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* ── Body ───────────────────────────────────────────────────────── */}
            {loading ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3">
                    <div className="w-9 h-9 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-500 text-sm">Loading rows…</p>
                </div>
            ) : error ? (
                <div className="m-6 bg-red-900/30 border border-red-700 rounded-xl p-5 text-red-300 text-sm">{error}</div>
            ) : (
                <div className="flex-1 overflow-hidden flex flex-col">

                    {/* ── Toolbar bar ─────────────────────────────────────────── */}
                    <div className="shrink-0 px-4 py-2.5 bg-gray-900/60 border-b border-gray-800 flex items-center gap-3 flex-wrap">

                        {/* Stats pills */}
                        <div className="flex items-center gap-2 text-xs">
                            <span className="bg-gray-800 border border-gray-700 rounded-lg px-2.5 py-1 text-gray-300">
                                <span className="text-orange-400 font-bold">{total.toLocaleString()}</span>
                                <span className="text-gray-500 ml-1">rows</span>
                            </span>
                            <span className="bg-gray-800 border border-gray-700 rounded-lg px-2.5 py-1 text-gray-300">
                                <span className="text-orange-400 font-bold">{headers.length}</span>
                                <span className="text-gray-500 ml-1">cols</span>
                            </span>
                            {activeFilter && (
                                <span className="bg-orange-500/15 border border-orange-500/30 text-orange-300 rounded-lg px-2.5 py-1 font-medium flex items-center gap-1.5">
                                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
                                    </svg>
                                    {activeFilter.col} = {activeFilter.val}
                                </span>
                            )}
                        </div>

                        {/* Divider */}
                        <div className="w-px h-5 bg-gray-700" />

                        {/* Filter controls */}
                        <div className="flex items-center gap-2">
                            <select
                                value={filterCol}
                                onChange={(e) => setFilterCol(e.target.value)}
                                className="bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500 max-w-[140px]"
                            >
                                <option value="">Filter by column…</option>
                                {headers.map(h => <option key={h} value={h}>{h}</option>)}
                            </select>
                            <input
                                type="text"
                                placeholder="Value…"
                                value={filterVal}
                                onChange={(e) => setFilterVal(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') applyFilter(); }}
                                className="bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-lg px-2 py-1.5 w-28 focus:outline-none focus:ring-1 focus:ring-orange-500"
                            />
                            <button
                                onClick={applyFilter}
                                className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                            >
                                Apply
                            </button>
                            {activeFilter && (
                                <button
                                    onClick={clearFilter}
                                    className="text-gray-400 hover:text-white text-xs px-2 py-1.5 rounded-lg hover:bg-gray-800 transition"
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        {/* Add Row button */}
                        <button
                            onClick={() => setShowAddRow(true)}
                            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border bg-orange-500/10 border-orange-500/30 text-orange-400 hover:bg-orange-500/20 transition"
                        >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                            Add Row
                        </button>

                        {/* Divider */}
                        <div className="w-px h-5 bg-gray-700 ml-auto" />

                        {/* Mode buttons */}
                        <div className="flex items-center gap-1.5">
                            <span className="text-gray-500 text-xs mr-1">Tools:</span>

                            {/* Edit mode button */}
                            <button
                                onClick={() => setTableMode('view')}
                                title="Edit cells — double-click any cell to change its value"
                                className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                                    tableMode === 'view'
                                        ? 'bg-orange-500/20 border-orange-500/50 text-orange-300'
                                        : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
                                }`}
                            >
                                <EditModeIcon />
                                Edit Cells
                            </button>

                            {/* Change header button */}
                            <button
                                onClick={() => setTableMode('set-header')}
                                title="Pick a row to become the new header — rows above it will be removed"
                                className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                                    tableMode === 'set-header'
                                        ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                                        : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
                                }`}
                            >
                                <HeaderModeIcon />
                                Change Header
                            </button>

                            {/* Column types button */}
                            <button
                                onClick={() => setShowTypesPanel(true)}
                                title="Set the data type for each column (text, integer, decimal, date)"
                                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 transition"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                </svg>
                                Column Types
                            </button>
                        </div>
                    </div>

                    {/* ── Mode hint strip ──────────────────────────────────────── */}
                    {tableMode === 'view' && (
                        <div className="shrink-0 px-5 py-1.5 bg-gray-900/30 border-b border-gray-800/50 flex items-center gap-2">
                            <svg className="w-3.5 h-3.5 text-gray-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <circle cx="12" cy="12" r="10" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
                            </svg>
                            <p className="text-gray-600 text-xs">
                                <span className="text-gray-500 font-medium">Edit mode:</span>
                                &nbsp;Double-click any cell to edit its value. Press&nbsp;<kbd className="bg-gray-800 border border-gray-700 rounded px-1 text-[10px]">Enter</kbd>&nbsp;to save or&nbsp;<kbd className="bg-gray-800 border border-gray-700 rounded px-1 text-[10px]">Esc</kbd>&nbsp;to cancel.
                            </p>
                        </div>
                    )}

                    {/* ── Table area ───────────────────────────────────────────── */}
                    <div className="flex-1 overflow-hidden flex flex-col">
                        {rows.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-center gap-2">
                                <svg className="w-10 h-10 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                <p className="text-gray-400 font-medium">No rows match your filter</p>
                                <button onClick={clearFilter} className="text-orange-400 hover:text-orange-300 text-sm transition">Clear filter</button>
                            </div>
                        ) : (
                            <EditableTable
                                headers={headers}
                                rows={rows}
                                columnTypes={columnTypes}
                                page={page}
                                pageSize={PAGE_SIZE}
                                tableMode={tableMode}
                                onSetTableMode={setTableMode}
                                onUpdateHeader={async (rowIndex) => {
                                    try {
                                        const absoluteIndex = (page - 1) * PAGE_SIZE + rowIndex;
                                        const data = await promoteHeader(activeUpload.id, absoluteIndex);
                                        fetchRows(1);
                                        setActiveUpload(prev => ({
                                            ...prev,
                                            headers: data.headers,
                                            row_count: data.row_count,
                                        }));
                                    } catch (err) {
                                        toast.error(getErrorMessage(err));
                                    }
                                }}
                                onUpdateRow={async (rowIndex, col, value) => {
                                    try {
                                        const absoluteIndex = (page - 1) * PAGE_SIZE + rowIndex;
                                        const updatedRow = { ...rows[rowIndex], [col]: value };
                                        await updateRow(activeUpload.id, absoluteIndex, updatedRow);
                                        const newRows = [...rows];
                                        newRows[rowIndex] = updatedRow;
                                        setRows(newRows);
                                    } catch (err) {
                                        toast.error(getErrorMessage(err));
                                    }
                                }}
                                onDeleteRow={async (rowIndex) => {
                                    try {
                                        const absoluteIndex = (page - 1) * PAGE_SIZE + rowIndex;
                                        await deleteRow(activeUpload.id, absoluteIndex);
                                        // Refresh — if we deleted the last row on a non-first page, step back
                                        const newTotal = total - 1;
                                        const lastValidPage = Math.max(1, Math.ceil(newTotal / PAGE_SIZE));
                                        const targetPage = Math.min(page, lastValidPage);
                                        fetchRows(targetPage, activeFilter?.col, activeFilter?.val);
                                    } catch (err) {
                                        toast.error(getErrorMessage(err));
                                    }
                                }}
                                onRenameHeader={async (oldCol, newName) => {
                                    try {
                                        await renameHeader(activeUpload.id, oldCol, newName);
                                        // Refresh rows on current page — headers and row keys have changed
                                        fetchRows(page, activeFilter?.col, activeFilter?.val);
                                    } catch (err) {
                                        alert(getErrorMessage(err));
                                    }
                                }}
                                onDeleteColumn={async (col) => {
                                    try {
                                        await deleteColumn(activeUpload.id, col);
                                        // If active filter was on the deleted column, clear it
                                        if (activeFilter?.col === col) {
                                            setActiveFilter(null);
                                            fetchRows(1);
                                        } else {
                                            fetchRows(page, activeFilter?.col, activeFilter?.val);
                                        }
                                    } catch (err) {
                                        alert(getErrorMessage(err));
                                    }
                                }}
                            />
                        )}
                    </div>

                    {/* ── Pagination ───────────────────────────────────────────── */}
                    <div className="shrink-0 px-5 py-2.5 border-t border-gray-800 flex items-center justify-between bg-gray-900/60">
                        <span className="text-gray-500 text-xs">
                            Rows&nbsp;
                            <span className="text-gray-400 font-medium">
                                {((page - 1) * PAGE_SIZE + 1).toLocaleString()}
                                &ndash;
                                {Math.min(page * PAGE_SIZE, total).toLocaleString()}
                            </span>
                            &nbsp;of&nbsp;<span className="text-gray-400 font-medium">{total.toLocaleString()}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                            <button
                                disabled={page <= 1}
                                onClick={() => fetchRows(page - 1, activeFilter?.col, activeFilter?.val)}
                                className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition"
                            >
                                ← Prev
                            </button>
                            <span className="px-3 py-1.5 text-xs text-gray-500 tabular-nums">
                                {page} / {totalPages}
                            </span>
                            <button
                                disabled={page >= totalPages}
                                onClick={() => fetchRows(page + 1, activeFilter?.col, activeFilter?.val)}
                                className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition"
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Add Row Modal ────────────────────────────────────────────── */}
            {showAddRow && (
                <AddRowModal
                    headers={headers}
                    onSave={async (newRows) => {
                        await appendRows(activeUpload.id, newRows);
                        setShowAddRow(false);
                        // Jump to last page so users see the new rows
                        const newTotal = total + newRows.length;
                        const lastPage = Math.ceil(newTotal / PAGE_SIZE);
                        fetchRows(lastPage, activeFilter?.col, activeFilter?.val);
                    }}
                    onClose={() => setShowAddRow(false)}
                />
            )}

            {/* ── Column Types Modal ───────────────────────────────────────── */}
            {showTypesPanel && (
                <ColumnTypesPanel
                    headers={headers}
                    columnTypes={columnTypes}
                    onSave={handleSaveColumnTypes}
                    onClose={() => setShowTypesPanel(false)}
                    saving={savingTypes}
                />
            )}
        </div>
    );
}
