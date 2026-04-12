import React, { useState } from 'react';
import { describeFilters } from './filterLogic';

/**
 * DataBlock
 * Renders an embedded data reference inside the Word-like document.
 * Styled black & white to match the document aesthetic.
 */
export default function DataBlock({ block, onEdit, onDelete }) {
    const [collapsed, setCollapsed] = useState(false);

    const { dataType, upload, column, columns, filters, rows = [], headers = [] } = block;
    const filterDesc = describeFilters(filters);
    const displayCols = dataType === 'values'
        ? [column]
        : (columns && columns.length > 0 ? columns : headers);

    const caption = dataType === 'values'
        ? `${column} — ${upload?.filename}${filterDesc ? ' (' + filterDesc + ')' : ''}`
        : `Table: ${upload?.filename}${filterDesc ? ' · ' + filterDesc : ''}`;

    return (
        <div
            contentEditable={false}
            className="my-4 border border-gray-400 bg-gray-50 rounded"
            style={{ fontFamily: 'inherit', fontSize: 'inherit' }}
        >
            {/* Caption bar */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-gray-200 border-b border-gray-400">
                <span className="text-xs text-gray-600 font-medium italic">{caption} · {rows.length} record(s)</span>
                <div className="flex items-center gap-1">
                    <button onClick={() => setCollapsed(p => !p)} className="text-gray-500 hover:text-black text-xs px-2 py-0.5 hover:bg-gray-300 rounded transition">
                        {collapsed ? 'Show' : 'Hide'}
                    </button>
                    <button onClick={onEdit} className="text-gray-500 hover:text-blue-700 text-xs px-2 py-0.5 hover:bg-gray-300 rounded transition">Edit</button>
                    <button onClick={onDelete} className="text-gray-500 hover:text-red-700 text-xs px-2 py-0.5 hover:bg-gray-300 rounded transition">Remove</button>
                </div>
            </div>

            {!collapsed && (
                <div className="px-3 py-2">
                    {rows.length === 0 ? (
                        <p className="text-sm text-gray-400 italic">No records match the filter.</p>
                    ) : dataType === 'values' ? (
                        <p className="text-sm text-gray-800 leading-relaxed">
                            {rows.map(r => r[column]).filter(v => v != null && String(v).trim()).join(', ')}
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '10pt' }}>
                                <thead>
                                    <tr>
                                        {displayCols.map(c => (
                                            <th key={c} style={{ border: '1px solid #374151', padding: '4px 8px', background: '#e5e7eb', textAlign: 'left', fontWeight: 600 }}>
                                                {c}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.slice(0, 200).map((row, i) => (
                                        <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                                            {displayCols.map(c => (
                                                <td key={c} style={{ border: '1px solid #d1d5db', padding: '3px 8px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {row[c] ?? ''}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {rows.length > 200 && (
                                <p className="text-xs text-gray-400 mt-1 italic">Showing 200 of {rows.length} rows. All rows included in Word export.</p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
