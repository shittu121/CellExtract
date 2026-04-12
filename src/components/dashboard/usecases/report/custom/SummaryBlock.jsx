import React, { useState } from 'react';
import { computeSummaryTable } from './summaryLogic';

/**
 * SummaryBlock
 * Renders a computed summary table inside the Word-like document.
 * Black & white styling to match the document.
 */
export default function SummaryBlock({ block, onEdit, onDelete }) {
    const [collapsed, setCollapsed] = useState(false);

    const { tableTitle, upload, metrics, rows = [] } = block;
    const computed = computeSummaryTable(rows, metrics);

    return (
        <div contentEditable={false} className="my-4 border border-gray-400 rounded bg-gray-50">
            {/* Caption */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-gray-200 border-b border-gray-400">
                <span className="text-xs text-gray-600 font-medium italic">
                    Summary: {tableTitle} — {upload?.filename}
                </span>
                <div className="flex items-center gap-1">
                    <button onClick={() => setCollapsed(p => !p)} className="text-gray-500 hover:text-black text-xs px-2 py-0.5 hover:bg-gray-300 rounded transition">
                        {collapsed ? 'Show' : 'Hide'}
                    </button>
                    <button onClick={onEdit} className="text-gray-500 hover:text-blue-700 text-xs px-2 py-0.5 hover:bg-gray-300 rounded transition">Edit</button>
                    <button onClick={onDelete} className="text-gray-500 hover:text-red-700 text-xs px-2 py-0.5 hover:bg-gray-300 rounded transition">Remove</button>
                </div>
            </div>

            {!collapsed && (
                <div className="px-3 py-3">
                    <p className="text-sm font-bold text-gray-900 mb-2">{tableTitle}</p>
                    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '10pt' }}>
                        <thead>
                            <tr>
                                <th style={{ border: '1px solid #374151', padding: '5px 10px', background: '#e5e7eb', textAlign: 'left', fontWeight: 600 }}>
                                    Description
                                </th>
                                <th style={{ border: '1px solid #374151', padding: '5px 10px', background: '#e5e7eb', textAlign: 'right', fontWeight: 600, width: '120px' }}>
                                    Value
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {computed.map((row, i) => (
                                <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                                    <td style={{ border: '1px solid #d1d5db', padding: '4px 10px' }}>{row.label}</td>
                                    <td style={{ border: '1px solid #d1d5db', padding: '4px 10px', textAlign: 'right', fontWeight: 600 }}>
                                        {String(row.value)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
