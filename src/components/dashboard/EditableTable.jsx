import React, { useState } from 'react';
import { EditIcon, CheckCircleIcon } from '../icons';

export default function EditableTable({ headers, rows, onUpdateHeader, onUpdateRow, page, pageSize }) {
    const [selectedHeader, setSelectedHeader] = useState(false);
    const [selectedRows, setSelectedRows] = useState(new Set());
    const [editingCell, setEditingCell] = useState(null); // { rowIndex, colName, originalValue }

    const toggleRow = (idx) => {
        const newSelected = new Set(selectedRows);
        if (newSelected.has(idx)) {
            newSelected.delete(idx);
        } else {
            newSelected.clear(); // Only allow one row selection for header promotion
            newSelected.add(idx);
        }
        setSelectedRows(newSelected);
    };

    const handlePromoteHeader = () => {
        if (selectedHeader && selectedRows.size === 1) {
            const rowIndex = Array.from(selectedRows)[0];
            const rowData = rows[rowIndex];
            
            if (window.confirm('Use this row as the new header?')) {
                onUpdateHeader(rowIndex, rowData);
                setSelectedHeader(false);
                setSelectedRows(new Set());
            }
        }
    };

    const handleCellBlur = (rowIndex, col, value) => {
        const original = editingCell?.originalValue;
        setEditingCell(null);
        // Skip the API call if the value hasn't actually changed
        if (String(value ?? '') !== String(original ?? '')) {
            onUpdateRow(rowIndex, col, value);
        }
    };

    return (
        <div className="flex-1 overflow-auto bg-gray-950 relative">
            {/* Header Promotion Action Bar */}
            {selectedHeader && selectedRows.size === 1 && (
                <div className="sticky top-0 z-30 bg-orange-600 text-white px-6 py-2 flex items-center justify-between shadow-lg">
                    <span className="text-sm font-bold flex items-center gap-2">
                        <CheckCircleIcon /> Row and Header selected. Ready to promote?
                    </span>
                    <button 
                        onClick={handlePromoteHeader}
                        className="bg-white text-orange-600 px-4 py-1 rounded-lg font-bold text-xs hover:bg-orange-50 transition"
                    >
                        Promote Selected Row to Header
                    </button>
                </div>
            )}

            <table className="w-full text-left text-sm border-collapse">
                <thead className="sticky top-0 z-20 bg-gray-900 border-b border-gray-700">
                    <tr>
                        <th className="px-4 py-3 border-r border-gray-800 w-12 text-center">
                            <input 
                                type="checkbox" 
                                checked={selectedHeader} 
                                onChange={(e) => setSelectedHeader(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-700 bg-gray-800 text-orange-500 focus:ring-orange-500 cursor-pointer"
                            />
                        </th>
                        <th className="px-4 py-3 text-gray-500 text-xs font-semibold border-r border-gray-800 w-12">#</th>
                        {headers.map((col) => (
                            <th
                                key={col}
                                className="px-4 py-3 text-xs text-orange-300 font-semibold whitespace-nowrap border-r border-gray-800 last:border-r-0 uppercase tracking-wide group"
                            >
                                <div className="flex items-center justify-between">
                                    <span>{col}</span>
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, idx) => (
                        <tr
                            key={idx}
                            className={`border-b border-gray-800/60 transition-colors ${selectedRows.has(idx) ? 'bg-orange-500/10' : 'hover:bg-gray-800/50'}`}
                        >
                            <td className="px-4 py-2.5 border-r border-gray-800 text-center">
                                <input 
                                    type="checkbox" 
                                    checked={selectedRows.has(idx)}
                                    onChange={() => toggleRow(idx)}
                                    className="w-4 h-4 rounded border-gray-700 bg-gray-800 text-orange-500 focus:ring-orange-500 cursor-pointer"
                                />
                            </td>
                            <td className="px-4 py-2.5 text-gray-600 text-xs border-r border-gray-800 font-mono">
                                {(page - 1) * pageSize + idx + 1}
                            </td>
                            {headers.map((col) => (
                                <td
                                    key={col}
                                    className="px-4 py-2.5 text-gray-300 border-r border-gray-800 last:border-r-0 max-w-xs group relative"
                                    onDoubleClick={() => setEditingCell({ rowIndex: idx, colName: col, originalValue: row[col] })}
                                >
                                    {editingCell?.rowIndex === idx && editingCell?.colName === col ? (
                                        <input
                                            autoFocus
                                            type="text"
                                            defaultValue={row[col]}
                                            onBlur={(e) => handleCellBlur(idx, col, e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleCellBlur(idx, col, e.target.value);
                                                if (e.key === 'Escape') setEditingCell(null);
                                            }}
                                            className="w-full bg-gray-700 text-white px-1 rounded border border-orange-500 outline-none"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-between overflow-hidden">
                                            <span className="block truncate">{row[col] != null ? String(row[col]) : <span className="text-gray-600 italic text-xs">null</span>}</span>
                                            <button
                                                onClick={() => setEditingCell({ rowIndex: idx, colName: col, originalValue: row[col] })}
                                                className="opacity-0 group-hover:opacity-100 p-1 hover:text-orange-400 transition ml-2 shrink-0"
                                            >
                                                <EditIcon className="w-3 h-3" />
                                            </button>
                                        </div>
                                    )}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
