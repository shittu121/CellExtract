import React, { useState } from 'react';

/**
 * DataTableBlock
 * Renders a resolved @table tag as a styled table in the preview.
 */
export default function DataTableBlock({ headers, rows, count, tag }) {
    const [expanded, setExpanded] = useState(true);
    const MAX_PREVIEW = 50;
    const shown = rows.slice(0, MAX_PREVIEW);

    return (
        <div className="my-3 rounded-xl border border-gray-700 overflow-hidden text-xs">
            {/* Table header bar */}
            <div
                className="flex items-center justify-between px-3 py-2 bg-gray-800 cursor-pointer select-none"
                onClick={() => setExpanded(p => !p)}
            >
                <div className="flex items-center gap-2">
                    <svg className="w-3.5 h-3.5 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M10 3v18M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" />
                    </svg>
                    <span className="font-mono text-orange-300 font-semibold">{tag}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-500">
                    <span>{count} row{count !== 1 ? 's' : ''} · {headers.length} col{headers.length !== 1 ? 's' : ''}</span>
                    <svg
                        className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`}
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </div>
            </div>

            {expanded && (
                <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                        <thead>
                            <tr>
                                {headers.map(h => (
                                    <th
                                        key={h}
                                        className="bg-orange-500/20 text-orange-300 font-semibold px-3 py-2 text-left border-b border-gray-700 whitespace-nowrap"
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((row, i) => (
                                <tr key={i} className={i % 2 === 0 ? 'bg-gray-900/60' : 'bg-gray-800/40'}>
                                    {row.map((cell, j) => (
                                        <td key={j} className="px-3 py-1.5 text-gray-300 border-b border-gray-800/60 whitespace-nowrap max-w-[200px] truncate">
                                            {cell ?? <span className="text-gray-600 italic">—</span>}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {rows.length > MAX_PREVIEW && (
                        <div className="px-3 py-2 text-gray-500 text-xs bg-gray-900 border-t border-gray-700">
                            Showing {MAX_PREVIEW} of {count} rows. Full data exported to Word.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
