import React, { useState, useMemo } from 'react';
import { formatCellValue } from '../../../../lib/formatCell';

const PAGE_SIZE = 50;

/** Status badge shown in the first column of every row */
function StatusBadge({ status, message }) {
    const cfg = {
        ok: {
            dot: 'bg-green-500',
            label: 'Clean',
            pill: 'bg-green-500/10 text-green-400 border-green-500/25',
        },
        original: {
            dot: 'bg-amber-400',
            label: 'Has Duplicates',
            pill: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
        },
        duplicate: {
            dot: 'bg-red-500',
            label: 'Duplicate',
            pill: 'bg-red-500/10 text-red-400 border-red-500/25',
        },
    }[status] ?? { dot: 'bg-gray-500', label: status, pill: 'bg-gray-500/10 text-gray-400 border-gray-500/25' };

    return (
        <div className="flex flex-col gap-1 min-w-[110px]">
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-semibold w-fit ${cfg.pill}`}>
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
                {cfg.label}
            </span>
            {message && (
                <p className="text-[10px] text-gray-500 leading-tight max-w-[180px]">{message}</p>
            )}
        </div>
    );
}

/**
 * ValidationTable
 *
 * Props
 * ─────
 * rows        {object[]}  output of runValidation() — filtered/searched by parent
 * headers     {string[]}  data column names (no _prefixed internal keys)
 * searchQuery {string}    current text search (for highlight)
 */
export default function ValidationTable({ rows, headers, searchQuery = '', columnTypes = {} }) {
    const [page, setPage] = useState(1);

    // Re-set to page 1 when rows change (filter/search applied)
    const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);

    const pageRows = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return rows.slice(start, start + PAGE_SIZE);
    }, [rows, safePage]);

    const highlight = (text) => {
        if (!searchQuery || !text) return text;
        const str = String(text);
        const idx = str.toLowerCase().indexOf(searchQuery.toLowerCase());
        if (idx === -1) return str;
        return (
            <>
                {str.slice(0, idx)}
                <mark className="bg-yellow-400/30 text-yellow-200 rounded-sm">{str.slice(idx, idx + searchQuery.length)}</mark>
                {str.slice(idx + searchQuery.length)}
            </>
        );
    };

    if (rows.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center gap-2">
                <svg className="w-10 h-10 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-gray-500 text-sm font-medium">No rows match this filter</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col flex-1 overflow-hidden">
            {/* Table scroll area */}
            <div className="flex-1 overflow-auto">
                <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-10 bg-gray-900 border-b border-gray-700">
                        <tr>
                            <th className="px-3 py-3 text-gray-500 font-semibold border-r border-gray-800 w-12 text-center">#</th>
                            <th className="px-3 py-3 text-gray-400 font-semibold border-r border-gray-800 whitespace-nowrap w-36">Status</th>
                            {headers.map(col => (
                                <th key={col} className="px-3 py-3 text-orange-300 font-semibold border-r border-gray-800 last:border-r-0 whitespace-nowrap uppercase tracking-wide">
                                    {col}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {pageRows.map((row, i) => {
                            const rowBg =
                                row._status === 'duplicate' ? 'bg-red-500/5 hover:bg-red-500/10' :
                                row._status === 'original'  ? 'bg-amber-500/5 hover:bg-amber-500/10' :
                                'hover:bg-gray-800/40';

                            return (
                                <tr key={i} className={`border-b border-gray-800/60 transition-colors ${rowBg}`}>
                                    <td className="px-3 py-2.5 border-r border-gray-800 text-center text-gray-600 font-mono">
                                        {row._rowNum}
                                    </td>
                                    <td className="px-3 py-2.5 border-r border-gray-800 align-top">
                                        <StatusBadge status={row._status} message={row._message} />
                                    </td>
                                    {headers.map(col => {
                                        const display = formatCellValue(row[col], columnTypes[col]);
                                        return (
                                            <td key={col} className="px-3 py-2.5 text-gray-300 border-r border-gray-800 last:border-r-0 max-w-[200px]">
                                                <span className="block truncate" title={display ?? ''}>
                                                    {display != null ? highlight(display) : <span className="text-gray-700 italic">—</span>}
                                                </span>
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="shrink-0 px-4 py-2.5 border-t border-gray-800 flex items-center justify-between bg-gray-900/60">
                    <span className="text-gray-500 text-xs">
                        Rows {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, rows.length)}{' '}
                        of {rows.length.toLocaleString()}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <button
                            disabled={safePage <= 1}
                            onClick={() => setPage(p => p - 1)}
                            className="px-3 py-1 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition"
                        >
                            ← Prev
                        </button>
                        <span className="px-2 text-xs text-gray-500 tabular-nums">{safePage} / {totalPages}</span>
                        <button
                            disabled={safePage >= totalPages}
                            onClick={() => setPage(p => p + 1)}
                            className="px-3 py-1 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition"
                        >
                            Next →
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
