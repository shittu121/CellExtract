import React, { useState } from 'react';
import { exportDeltaToWord } from './deltaWordExport';
import { loadBranding } from '../../../../lib/brandingStorage';
import { describeDelta } from './deltaLogic';

const TABS = [
    { id: 'added',   label: 'Added',     color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/30' },
    { id: 'removed', label: 'Removed',   color: 'text-red-400',   bg: 'bg-red-500/10 border-red-500/30' },
    { id: 'changed', label: 'Changed',   color: 'text-yellow-400',bg: 'bg-yellow-500/10 border-yellow-500/30' },
    { id: 'summary', label: 'Summary',   color: 'text-gray-300',  bg: 'bg-gray-700/30 border-gray-600/30' },
];

function StatCard({ label, count, colorClass }) {
    return (
        <div className={`flex-1 rounded-xl border px-4 py-3 text-center ${colorClass}`}>
            <p className="text-2xl font-bold text-white">{count}</p>
            <p className="text-xs font-semibold mt-0.5 uppercase tracking-wider">{label}</p>
        </div>
    );
}

function SimpleTable({ columns, rows }) {
    if (rows.length === 0) return (
        <p className="text-gray-500 text-sm italic py-4 text-center">No rows in this category.</p>
    );
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
                <thead>
                    <tr>
                        {columns.map(c => (
                            <th key={c} className="border border-gray-700 bg-gray-800 px-3 py-2 text-left text-gray-300 font-semibold whitespace-nowrap">{c}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-800/50'}>
                            {columns.map(c => (
                                <td key={c} className="border border-gray-800 px-3 py-1.5 text-gray-300 whitespace-nowrap max-w-[200px] truncate">{String(row[c] ?? '')}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function ChangedTable({ columns, entries }) {
    if (entries.length === 0) return (
        <p className="text-gray-500 text-sm italic py-4 text-center">No changed rows.</p>
    );
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
                <thead>
                    <tr>
                        {columns.map(c => (
                            <th key={c} className="border border-gray-700 bg-gray-800 px-3 py-2 text-left text-gray-300 font-semibold whitespace-nowrap">{c}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {entries.map((entry, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-800/50'}>
                            {columns.map(c => {
                                const isDiff = entry.diffs.includes(c);
                                return (
                                    <td key={c} className="border border-gray-800 px-3 py-1.5 whitespace-nowrap max-w-[220px]">
                                        {isDiff ? (
                                            <span>
                                                <span className="line-through text-red-400 mr-1">{String(entry.before[c] ?? '')}</span>
                                                <span className="bg-yellow-400/20 text-yellow-300 px-1 rounded">{String(entry.after[c] ?? '')}</span>
                                            </span>
                                        ) : (
                                            <span className="text-gray-300">{String(entry.after[c] ?? '')}</span>
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/**
 * DeltaResults
 * Displays the output of computeDelta() and allows Word export.
 *
 * Props:
 *   delta         — result from computeDelta()
 *   baseUpload    — { filename, ... }
 *   compareUpload — { filename, ... }
 *   onBack        () => void
 */
export default function DeltaResults({ delta, baseUpload, compareUpload, onBack }) {
    const [activeTab, setActiveTab] = useState('added');
    const [exported, setExported]   = useState(false);

    const { added, removed, changed, unchanged, allColumns, keyColumns } = delta;

    const handleExport = () => {
        const branding = loadBranding();
        const name = `Delta — ${baseUpload?.filename} vs ${compareUpload?.filename}`;
        exportDeltaToWord(name, delta, baseUpload, compareUpload, branding);
        setExported(true);
        setTimeout(() => setExported(false), 3000);
    };

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="text-gray-400 hover:text-white transition p-1.5 rounded-lg hover:bg-gray-800">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <div>
                        <h2 className="text-white font-bold text-base">Delta Results</h2>
                        <p className="text-gray-400 text-xs mt-0.5 truncate max-w-[400px]">
                            {baseUpload?.filename} <span className="text-gray-600">vs</span> {compareUpload?.filename}
                            <span className="ml-2 text-gray-500">· Key: {keyColumns.join(', ')}</span>
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleExport}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                        exported ? 'bg-green-600 text-white' : 'bg-teal-600 hover:bg-teal-500 text-white'
                    }`}
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {exported ? '✓ Exported!' : 'Export to Word'}
                </button>
            </div>

            {/* Stat cards */}
            <div className="shrink-0 px-6 py-4 flex gap-3">
                <StatCard label="Added"     count={added.length}     colorClass="bg-green-500/10 border border-green-500/30 text-green-400" />
                <StatCard label="Removed"   count={removed.length}   colorClass="bg-red-500/10 border border-red-500/30 text-red-400" />
                <StatCard label="Changed"   count={changed.length}   colorClass="bg-yellow-500/10 border border-yellow-500/30 text-yellow-400" />
                <StatCard label="Unchanged" count={unchanged.length} colorClass="bg-gray-700/30 border border-gray-700 text-gray-400" />
            </div>

            {/* Tabs */}
            <div className="shrink-0 px-6 flex gap-1 border-b border-gray-800">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === tab.id
                                ? `border-teal-500 ${tab.color}`
                                : 'border-transparent text-gray-500 hover:text-gray-300'
                        }`}
                    >
                        {tab.label}
                        <span className="ml-1.5 text-xs opacity-70">
                            {tab.id === 'added' ? added.length
                                : tab.id === 'removed' ? removed.length
                                : tab.id === 'changed' ? changed.length
                                : ''}
                        </span>
                    </button>
                ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-auto px-6 py-4">
                {activeTab === 'added' && (
                    <SimpleTable columns={allColumns} rows={added} />
                )}
                {activeTab === 'removed' && (
                    <SimpleTable columns={allColumns} rows={removed} />
                )}
                {activeTab === 'changed' && (
                    <ChangedTable columns={allColumns} entries={changed} />
                )}
                {activeTab === 'summary' && (
                    <div className="max-w-lg space-y-3">
                        <p className="text-gray-300 text-sm font-semibold">{describeDelta(delta)}</p>
                        <table className="w-full text-sm border-collapse">
                            <tbody>
                                {[
                                    ['Base file', baseUpload?.filename],
                                    ['Comparison file', compareUpload?.filename],
                                    ['Key column(s)', keyColumns.join(', ')],
                                    ['Rows added', added.length],
                                    ['Rows removed', removed.length],
                                    ['Rows changed', changed.length],
                                    ['Rows unchanged', unchanged.length],
                                    ['Total base rows', added.length + changed.length + unchanged.length + removed.length],
                                    ['Total comparison rows', added.length + changed.length + unchanged.length],
                                ].map(([label, val]) => (
                                    <tr key={label} className="border-b border-gray-800">
                                        <td className="py-2 pr-4 text-gray-400 font-medium">{label}</td>
                                        <td className="py-2 text-white">{val}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
