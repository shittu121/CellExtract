/**
 * ReportView.jsx
 *
 * Renders the generated report. Sub-components:
 *   SummaryCards      — total rows, cols, completeness score
 *   QualityAlert      — highlights columns with >20% blank values
 *   ColumnStatRow     — one row per column in the stats table
 *   TopValuesBar      — mini frequency bar chart per column
 *   ExportReportBtn   — downloads the report as CSV
 */
import React, { useState } from 'react';
import { formatCellValue } from '../../../../lib/formatCell';

// ── helpers ───────────────────────────────────────────────────────────────────

function completenessColor(pct) {
    if (pct >= 90) return 'text-green-400';
    if (pct >= 70) return 'text-amber-400';
    return 'text-red-400';
}

function completenessBarColor(pct) {
    if (pct >= 90) return 'bg-green-500';
    if (pct >= 70) return 'bg-amber-500';
    return 'bg-red-500';
}

function typeChip(type) {
    const map = {
        integer: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        decimal: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
        date:    'bg-teal-500/10 text-teal-400 border-teal-500/20',
        boolean: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
        text:    'bg-gray-700/50 text-gray-400 border-gray-700',
    };
    return map[type] || map.text;
}

// ── CSV export ────────────────────────────────────────────────────────────────

function downloadReportCSV(report, uploadName, selectedCols) {
    const headers = ['Column', 'Total Rows', 'Filled', 'Blank', 'Blank %', 'Unique Values', 'Completeness %', 'Detected Type', 'Top Value', 'Top Value Count'];
    const rows = report.columnStats.map(s => [
        s.col, s.total, s.filled, s.blanks, s.blankPct,
        s.unique, s.completeness, s.detectedType,
        s.topValues[0]?.value ?? '', s.topValues[0]?.count ?? '',
    ]);
    const escape = v => {
        const str = String(v ?? '');
        return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csv = [headers, ...rows].map(row => row.map(escape).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: `${uploadName}_report.csv` });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SummaryCards({ summary }) {
    const cards = [
        { label: 'Total Rows',   value: summary.totalRows.toLocaleString(),  color: 'text-white'        },
        { label: 'Columns',      value: summary.totalCols.toLocaleString(),  color: 'text-white'        },
        { label: 'Filled Cells', value: summary.filledCells.toLocaleString(), color: 'text-green-400'   },
        { label: 'Empty Cells',  value: summary.emptyCells.toLocaleString(), color: summary.emptyCells > 0 ? 'text-amber-400' : 'text-gray-500' },
        {
            label: 'Completeness',
            value: `${summary.completeness}%`,
            color: completenessColor(summary.completeness),
        },
    ];
    return (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {cards.map(c => (
                <div key={c.label} className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-center">
                    <p className={`font-black text-xl ${c.color}`}>{c.value}</p>
                    <p className="text-gray-600 text-[10px] mt-0.5">{c.label}</p>
                </div>
            ))}
        </div>
    );
}

function QualityAlert({ qualityIssues }) {
    if (qualityIssues.length === 0) return (
        <div className="flex items-center gap-3 bg-green-950/30 border border-green-800/40 rounded-xl px-4 py-3">
            <svg className="w-4 h-4 text-green-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-green-300 text-sm font-semibold">All columns have less than 20% blank values — data looks complete.</p>
        </div>
    );
    return (
        <div className="bg-amber-950/30 border border-amber-800/40 rounded-xl px-4 py-3 flex flex-col gap-2">
            <p className="text-amber-300 text-sm font-semibold flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                {qualityIssues.length} column{qualityIssues.length > 1 ? 's' : ''} with high blank rates
            </p>
            <div className="flex flex-wrap gap-2">
                {qualityIssues.map(s => (
                    <span key={s.col} className="text-xs bg-amber-900/40 text-amber-300 border border-amber-700/40 rounded-full px-2.5 py-1 font-semibold">
                        {s.col} — {s.blankPct}% blank
                    </span>
                ))}
            </div>
        </div>
    );
}

function TopValuesBar({ topValues, filled }) {
    if (!topValues.length) return <span className="text-gray-700 text-xs italic">no data</span>;
    return (
        <div className="flex flex-col gap-1 w-full max-w-xs">
            {topValues.map(({ value, count, pct }) => (
                <div key={value} className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-800 rounded-full h-1.5">
                        <div className="bg-orange-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-gray-400 text-[10px] font-mono w-8 text-right">{pct}%</span>
                    <span className="text-gray-300 text-[10px] truncate max-w-[100px]" title={value}>{value}</span>
                </div>
            ))}
        </div>
    );
}

function ColumnStatRow({ stat, isExpanded, onToggle }) {
    return (
        <>
            <tr
                onClick={onToggle}
                className="border-b border-gray-800 hover:bg-gray-900/40 cursor-pointer transition"
            >
                <td className="px-4 py-3 font-semibold text-white text-sm">
                    <div className="flex items-center gap-2">
                        <svg className={`w-3 h-3 text-gray-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                        <span className="truncate max-w-[160px]" title={stat.col}>{stat.col}</span>
                    </div>
                </td>
                <td className="px-4 py-3 text-center">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${typeChip(stat.detectedType)}`}>
                        {stat.detectedType}
                    </span>
                </td>
                <td className="px-4 py-3 text-center text-gray-300 text-sm">{stat.unique.toLocaleString()}</td>
                <td className="px-4 py-3 text-center text-gray-400 text-sm">{stat.blanks.toLocaleString()}</td>
                <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-800 rounded-full h-2 min-w-[60px]">
                            <div
                                className={`h-2 rounded-full transition-all ${completenessBarColor(stat.completeness)}`}
                                style={{ width: `${stat.completeness}%` }}
                            />
                        </div>
                        <span className={`text-xs font-bold w-9 text-right ${completenessColor(stat.completeness)}`}>
                            {stat.completeness}%
                        </span>
                    </div>
                </td>
            </tr>
            {isExpanded && (
                <tr className="border-b border-gray-800 bg-gray-900/30">
                    <td colSpan={5} className="px-8 py-4">
                        <div className="flex flex-col gap-2">
                            <p className="text-gray-500 text-[10px] font-semibold uppercase tracking-wide mb-1">
                                Top {stat.topValues.length} most frequent values
                                {stat.filled > 0 && <span className="text-gray-700 ml-2">(out of {stat.filled.toLocaleString()} filled)</span>}
                            </p>
                            <TopValuesBar topValues={stat.topValues} filled={stat.filled} />
                        </div>
                    </td>
                </tr>
            )}
        </>
    );
}

// ── Main component ────────────────────────────────────────────────────────────

/**
 * ReportView
 *
 * Props
 * ─────
 * upload        the source upload record
 * selectedCols  string[]
 * report        output of buildReport()
 * onBack()      → go back to setup
 * onBackToUseCases()
 */
export default function ReportView({ upload, selectedCols, report, onBack, onBackToUseCases, onGoToCustomReport }) {
    const [expandedCol, setExpandedCol] = useState(null);
    const [exported,    setExported]    = useState(false);

    const toggleCol = (col) => setExpandedCol(prev => prev === col ? null : col);

    const handleExport = () => {
        downloadReportCSV(report, upload.filename.replace(/\.[^.]+$/, ''), selectedCols);
        setExported(true);
        setTimeout(() => setExported(false), 2500);
    };

    return (
        <div className="flex flex-col overflow-x-hidden">
            {/* Header */}
            <div className="shrink-0 px-6 py-4 border-b border-gray-800 bg-gray-950 flex items-center gap-3 flex-wrap">
                <button onClick={onBack} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1.5">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    Reconfigure
                </button>
                <span className="text-gray-700">/</span>
                <div className="flex-1 min-w-0">
                    <h2 className="text-base font-bold text-white truncate">Report — {upload.filename}</h2>
                    <p className="text-gray-500 text-xs mt-0.5">{selectedCols.length} columns · {report.summary.totalRows.toLocaleString()} rows</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleExport}
                        className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg border transition ${
                            exported
                                ? 'bg-green-700/20 text-green-400 border-green-700/40'
                                : 'bg-gray-800 text-gray-300 border-gray-700 hover:border-gray-600 hover:text-white'
                        }`}
                    >
                        {exported ? (
                            <><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>Downloaded!</>
                        ) : (
                            <><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>Export CSV</>
                        )}
                    </button>
                    <button onClick={onBackToUseCases} className="text-gray-500 hover:text-gray-300 text-xs transition px-2 py-1 rounded hover:bg-gray-800">
                        ← Use Cases
                    </button>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6 flex flex-col gap-6">

                {/* Summary cards */}
                <SummaryCards summary={report.summary} />

                {/* Quality alert */}
                <QualityAlert qualityIssues={report.qualityIssues} />

                {/* Column stats table */}
                <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-auto">
                    <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                        <p className="text-white font-semibold text-sm">Column Statistics</p>
                        <p className="text-gray-600 text-xs">Click a row to expand top values</p>
                    </div>
                    <div className="overflow-auto">
                        <table className="w-full h-full text-left min-w-[500px]">
                            <thead>
                                <tr className="border-b border-gray-800 bg-gray-900/80">
                                    <th className="px-4 py-2.5 text-gray-500 text-[10px] font-semibold uppercase tracking-wide">Column</th>
                                    <th className="px-4 py-2.5 text-gray-500 text-[10px] font-semibold uppercase tracking-wide text-center">Type</th>
                                    <th className="px-4 py-2.5 text-gray-500 text-[10px] font-semibold uppercase tracking-wide text-center">Unique</th>
                                    <th className="px-4 py-2.5 text-gray-500 text-[10px] font-semibold uppercase tracking-wide text-center">Blanks</th>
                                    <th className="px-4 py-2.5 text-gray-500 text-[10px] font-semibold uppercase tracking-wide">Completeness</th>
                                </tr>
                            </thead>
                            <tbody>
                                {report.columnStats.map(stat => (
                                    <ColumnStatRow
                                        key={stat.col}
                                        stat={stat}
                                        isExpanded={expandedCol === stat.col}
                                        onToggle={() => toggleCol(stat.col)}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Custom Report — link to actual use case */}
                <button
                    onClick={onGoToCustomReport}
                    className="group w-full text-left bg-gray-900 hover:bg-gray-800/80 border border-purple-500/20 hover:border-purple-500/50 rounded-xl px-6 py-5 flex items-center gap-4 transition-all"
                >
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 group-hover:bg-purple-500/20 flex items-center justify-center shrink-0 transition">
                        <svg className="w-5 h-5 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                            <p className="text-white font-semibold text-sm">Custom Report</p>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-purple-500/15 text-purple-300 border-purple-500/30">Word Export</span>
                        </div>
                        <p className="text-gray-500 text-xs">Write your own narrative report, embed live data tables, apply your company branding, and export to Word.</p>
                    </div>
                    <svg className="w-4 h-4 text-purple-400 shrink-0 opacity-0 group-hover:opacity-100 transition" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </button>

            </div>
        </div>
    );
}
