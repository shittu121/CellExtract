import React, { useState, useRef } from 'react';
import { EditIcon, TrashIcon } from '../icons';
import { TypeBadge } from './ColumnTypesPanel';
import { formatCellValue } from '../../lib/formatCell';

function PencilIcon() {
    return (
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round"
                d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H9v-2a2 2 0 01.586-1.414z" />
        </svg>
    );
}

/**
 * EditableTable
 *
 * tableMode: 'view' | 'set-header'
 *   view       – cells are double-click editable; headers are inline-renameable; rows are deletable
 *   set-header – rows are clickable for header promotion
 *
 * Props
 * ─────
 * headers, rows, page, pageSize
 * tableMode, onSetTableMode(mode)
 * onUpdateRow(rowIndex, col, value)
 * onUpdateHeader(rowIndex)
 * onRenameHeader(oldCol, newName)
 * onDeleteRow(rowIndex)
 */
export default function EditableTable({
    headers,
    rows,
    columnTypes = {},
    onUpdateHeader,
    onUpdateRow,
    onRenameHeader,
    onDeleteRow,
    onDeleteColumn,
    page,
    pageSize,
    tableMode = 'view',
    onSetTableMode,
}) {
    // Cell editing
    const [editingCell, setEditingCell] = useState(null); // { rowIndex, colName, originalValue }

    // Header renaming
    const [editingHeader, setEditingHeader] = useState(null); // colName
    const [headerEditValue, setHeaderEditValue] = useState('');
    const headerInputRef = useRef(null);

    // Row deletion
    const [pendingDeleteRow, setPendingDeleteRow] = useState(null); // rowIndex
    const [deletingRows, setDeletingRows] = useState(new Set()); // rowIndex

    // Column deletion
    const [pendingDeleteCol, setPendingDeleteCol] = useState(null); // colName
    const [deletingColNames, setDeletingColNames] = useState(new Set()); // colName

    // Header-mode row selection
    const [selectedRowIndex, setSelectedRowIndex] = useState(null);

    const isHeaderMode = tableMode === 'set-header';

    // ── cell editing ──────────────────────────────────────────────────────────
    const handleCellBlur = (rowIndex, col, value) => {
        const original = editingCell?.originalValue;
        setEditingCell(null);
        if (String(value ?? '') !== String(original ?? '')) {
            onUpdateRow(rowIndex, col, value);
        }
    };

    // ── header rename ─────────────────────────────────────────────────────────
    const startHeaderEdit = (col) => {
        setEditingHeader(col);
        setHeaderEditValue(col);
        setTimeout(() => headerInputRef.current?.select(), 0);
    };

    const commitHeaderEdit = (col) => {
        const trimmed = headerEditValue.trim();
        setEditingHeader(null);
        setHeaderEditValue('');
        if (trimmed && trimmed !== col) {
            onRenameHeader(col, trimmed);
        }
    };

    const cancelHeaderEdit = () => {
        setEditingHeader(null);
        setHeaderEditValue('');
    };

    // ── row delete ────────────────────────────────────────────────────────────
    const confirmDelete = async (idx) => {
        setPendingDeleteRow(null);
        setDeletingRows(prev => new Set(prev).add(idx));
        try {
            await onDeleteRow(idx);
        } finally {
            setDeletingRows(prev => { const s = new Set(prev); s.delete(idx); return s; });
        }
    };

    // ── column delete ─────────────────────────────────────────────────────────
    const confirmDeleteCol = async (col) => {
        setPendingDeleteCol(null);
        setDeletingColNames(prev => new Set(prev).add(col));
        try {
            await onDeleteColumn(col);
        } finally {
            setDeletingColNames(prev => { const s = new Set(prev); s.delete(col); return s; });
        }
    };

    // ── header promotion ──────────────────────────────────────────────────────
    const handleRowClick = (idx) => {
        if (!isHeaderMode) return;
        setSelectedRowIndex(prev => (prev === idx ? null : idx));
    };

    const handleConfirmHeader = () => {
        if (selectedRowIndex === null) return;
        onUpdateHeader(selectedRowIndex);
        setSelectedRowIndex(null);
        onSetTableMode('view');
    };

    const absoluteRow = (idx) => (page - 1) * pageSize + idx + 1;

    return (
        <div className="flex-1 flex flex-col overflow-hidden bg-gray-950">

            {/* ── Header-mode instruction banner ─────────────────────────── */}
            {isHeaderMode && (
                <div className="shrink-0 z-30 bg-indigo-950 border-b-2 border-indigo-500 px-5 py-3 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 w-7 h-7 rounded-full bg-indigo-500 flex items-center justify-center text-white font-black text-xs shrink-0">?</div>
                        <div>
                            <p className="text-indigo-100 font-bold text-sm leading-snug">
                                Click the row you want to use as the new header
                            </p>
                            <p className="text-indigo-300 text-xs mt-1 leading-relaxed">
                                That row becomes the column names.&nbsp;
                                <span className="text-indigo-200 font-medium">All rows above it will be discarded.</span>
                            </p>
                            {selectedRowIndex !== null && (
                                <p className="text-indigo-200 text-xs mt-1.5 font-semibold">
                                    ✓ Row {absoluteRow(selectedRowIndex)} selected — click &ldquo;Confirm&rdquo; to apply.
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pt-0.5">
                        {selectedRowIndex !== null ? (
                            <button
                                onClick={handleConfirmHeader}
                                className="bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg transition shadow-lg shadow-indigo-500/30"
                            >
                                Confirm — Use Row {absoluteRow(selectedRowIndex)}
                            </button>
                        ) : (
                            <span className="text-indigo-400 text-xs italic">No row selected yet</span>
                        )}
                        <button
                            onClick={() => { setSelectedRowIndex(null); onSetTableMode('view'); }}
                            className="text-indigo-300 hover:text-white text-xs px-3 py-2 rounded-lg border border-indigo-700 hover:border-indigo-400 transition"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* ── Table ─────────────────────────────────────────────────────── */}
            <div className="flex-1 overflow-auto">
                <table className="w-full text-left text-sm border-collapse">

                    {/* thead */}
                    <thead className="sticky top-0 z-20 bg-gray-900 border-b border-gray-700">
                        <tr>
                            {/* Row number / actions header */}
                            <th className="px-3 py-3 text-gray-600 text-xs font-semibold border-r border-gray-800 w-14 text-center select-none">
                                #
                            </th>

                            {/* Column headers */}
                            {headers.map((col) => (
                                <th
                                    key={col}
                                    className="px-4 py-3 text-xs font-semibold whitespace-nowrap border-r border-gray-800 last:border-r-0 uppercase tracking-wide"
                                >
                                    {!isHeaderMode && editingHeader === col ? (
                                        /* ── Inline header rename input ── */
                                        <div className="flex items-center gap-1 min-w-[80px]">
                                            <input
                                                ref={headerInputRef}
                                                type="text"
                                                value={headerEditValue}
                                                onChange={(e) => setHeaderEditValue(e.target.value)}
                                                onBlur={() => commitHeaderEdit(col)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') { e.preventDefault(); commitHeaderEdit(col); }
                                                    if (e.key === 'Escape') cancelHeaderEdit();
                                                }}
                                                className="w-full bg-gray-800 text-orange-200 text-xs px-2 py-1 rounded border border-orange-500 outline-none font-semibold tracking-wide"
                                                autoFocus
                                            />
                                        </div>
                                    ) : pendingDeleteCol === col ? (
                                        /* ── Inline delete-column confirmation ── */
                                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                                            <span className="text-red-300 text-[10px] font-semibold">Delete column</span>
                                            <span className="text-orange-300 text-[10px] font-bold">{col}</span>
                                            <span className="text-red-300 text-[10px]">and all its data?</span>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); confirmDeleteCol(col); }}
                                                className="text-[10px] font-bold bg-red-600 hover:bg-red-500 text-white px-1.5 py-0.5 rounded transition leading-none"
                                            >
                                                Delete
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setPendingDeleteCol(null); }}
                                                className="text-gray-400 hover:text-white text-xs px-0.5 transition leading-none"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ) : deletingColNames.has(col) ? (
                                        /* ── Deleting indicator ── */
                                        <div className="flex items-center gap-1.5">
                                            <div className="w-3 h-3 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                                            <span className="text-red-400 text-[10px]">Deleting…</span>
                                        </div>
                                    ) : (
                                        /* ── Column name + type badge + action buttons ── */
                                        <div className="flex items-center gap-1.5 group/hdr">
                                            <span className="text-orange-300">{col}</span>
                                            {!isHeaderMode && columnTypes[col] && columnTypes[col] !== 'text' && (
                                                <TypeBadge type={columnTypes[col]} />
                                            )}
                                            {!isHeaderMode && (
                                                <>
                                                    <button
                                                        onClick={() => startHeaderEdit(col)}
                                                        title={`Rename column "${col}"`}
                                                        className="opacity-0 group-hover/hdr:opacity-100 p-0.5 text-gray-500 hover:text-orange-400 transition shrink-0"
                                                    >
                                                        <PencilIcon />
                                                    </button>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setPendingDeleteCol(col); }}
                                                        title={`Delete column "${col}" and all its data`}
                                                        className="opacity-0 group-hover/hdr:opacity-100 p-0.5 text-gray-500 hover:text-red-400 transition shrink-0"
                                                    >
                                                        <TrashIcon className="w-3 h-3" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    {/* tbody */}
                    <tbody>
                        {rows.map((row, idx) => {
                            const isSelected = selectedRowIndex === idx;
                            const isDeleting = deletingRows.has(idx);
                            const isPendingDelete = pendingDeleteRow === idx;

                            const rowBase = isHeaderMode
                                ? isSelected
                                    ? 'bg-indigo-500/15 border-indigo-500/30 cursor-pointer'
                                    : 'hover:bg-indigo-500/8 cursor-pointer'
                                : isPendingDelete
                                    ? 'bg-red-500/10 border-red-800/60'
                                    : isDeleting
                                        ? 'opacity-40 pointer-events-none'
                                        : 'hover:bg-gray-800/50';

                            return (
                                <tr
                                    key={idx}
                                    onClick={() => handleRowClick(idx)}
                                    className={`group/row border-b border-gray-800/60 transition-colors ${rowBase}`}
                                >
                                    {/* ── Row number / delete column ── */}
                                    <td className="px-3 py-2.5 border-r border-gray-800 text-center align-middle w-14">
                                        {isPendingDelete ? (
                                            /* Inline delete confirmation */
                                            <div className="flex items-center justify-center gap-1">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); confirmDelete(idx); }}
                                                    className="text-[10px] font-bold bg-red-600 hover:bg-red-500 text-white px-1.5 py-0.5 rounded transition leading-none"
                                                    title="Confirm delete"
                                                >
                                                    Del
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setPendingDeleteRow(null); }}
                                                    className="text-gray-400 hover:text-white text-xs px-0.5 transition leading-none"
                                                    title="Cancel"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ) : isHeaderMode ? (
                                            /* Header-mode: circle selector */
                                            <div className="flex items-center justify-center gap-1.5">
                                                {isSelected ? (
                                                    <>
                                                        <span className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center shrink-0">
                                                            <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                            </svg>
                                                        </span>
                                                        <span className="text-indigo-300 text-xs font-mono font-bold">{absoluteRow(idx)}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="w-4 h-4 rounded-full border-2 border-gray-700 shrink-0" />
                                                        <span className="text-gray-600 text-xs font-mono">{absoluteRow(idx)}</span>
                                                    </>
                                                )}
                                            </div>
                                        ) : (
                                            /* View mode: row number + trash icon on hover */
                                            <div className="flex items-center justify-between gap-1">
                                                <span className="text-gray-600 text-xs font-mono">{absoluteRow(idx)}</span>
                                                {!isDeleting && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setPendingDeleteRow(idx); }}
                                                        title="Delete this row"
                                                        className="opacity-0 group-hover/row:opacity-100 text-gray-600 hover:text-red-400 transition shrink-0"
                                                    >
                                                        <TrashIcon />
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>

                                    {/* ── Data cells ── */}
                                    {headers.map((col) => (
                                        <td
                                            key={col}
                                            className="px-4 py-2.5 text-gray-300 border-r border-gray-800 last:border-r-0 max-w-xs group/cell relative"
                                            onDoubleClick={() => {
                                                if (isHeaderMode || isPendingDelete) return;
                                                setEditingCell({ rowIndex: idx, colName: col, originalValue: row[col] });
                                            }}
                                        >
                                            {!isHeaderMode && editingCell?.rowIndex === idx && editingCell?.colName === col ? (
                                                /* Inline cell editor */
                                                <input
                                                    autoFocus
                                                    type="text"
                                                    defaultValue={row[col] ?? ''}
                                                    onBlur={(e) => handleCellBlur(idx, col, e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') handleCellBlur(idx, col, e.target.value);
                                                        if (e.key === 'Escape') setEditingCell(null);
                                                    }}
                                                    className="w-full bg-gray-700 text-white px-2 py-0.5 rounded border border-orange-500 outline-none text-sm"
                                                />
                                            ) : (
                                                <div className="flex items-center justify-between overflow-hidden gap-1">
                                                    <span className={`block truncate ${isSelected && isHeaderMode ? 'text-indigo-200 font-semibold' : ''}`}>
                                                        {(() => {
                                                            const formatted = formatCellValue(row[col], columnTypes[col]);
                                                            return formatted != null
                                                                ? formatted
                                                                : <span className="text-gray-600 italic text-xs">—</span>;
                                                        })()}
                                                    </span>
                                                    {/* Edit pencil — view mode only */}
                                                    {!isHeaderMode && !isPendingDelete && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setEditingCell({ rowIndex: idx, colName: col, originalValue: row[col] });
                                                            }}
                                                            title="Edit cell"
                                                            className="opacity-0 group-hover/cell:opacity-100 p-1 text-gray-500 hover:text-orange-400 transition shrink-0"
                                                        >
                                                            <EditIcon className="w-3 h-3" />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
