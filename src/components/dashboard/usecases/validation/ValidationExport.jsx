/**
 * ValidationExport.jsx
 *
 * Export sub-component for the Data Validation use case.
 * Covers the "Deduplication Export" feature — lets users download
 * the validated dataset in three modes:
 *
 *   1. All rows + Validation_Status column
 *   2. Clean rows only (deduplicated)
 *   3. Issues only (original + duplicate rows) with Conflict_Row column
 *
 * All processing is client-side — no backend call needed.
 */
import React, { useState } from 'react';
import { formatCellValue } from '../../../../lib/formatCell';

// ── CSV helpers ───────────────────────────────────────────────────────────────

function escapeCSV(v) {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
}

function rowsToCSV(rows, headers) {
    const headerLine = headers.map(escapeCSV).join(',');
    const body = rows.map(row => headers.map(h => escapeCSV(row[h] ?? '')).join(',')).join('\n');
    return `${headerLine}\n${body}`;
}

function downloadCSV(content, filename) {
    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ── Export option card ────────────────────────────────────────────────────────

function ExportCard({ title, description, count, countLabel, accent, icon, onExport, justExported }) {
    return (
        <div className={`rounded-xl border p-5 flex flex-col gap-4 ${accent.bg} ${accent.border}`}>
            <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg}`}>
                    {icon}
                </div>
                <div className="flex-1 min-w-0">
                    <p className={`font-bold text-sm ${accent.text}`}>{title}</p>
                    <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{description}</p>
                </div>
                <div className="text-right shrink-0">
                    <p className={`font-black text-xl ${accent.text}`}>{count.toLocaleString()}</p>
                    <p className="text-gray-600 text-[10px]">{countLabel}</p>
                </div>
            </div>
            <button
                onClick={onExport}
                className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition ${
                    justExported
                        ? 'bg-green-600/20 text-green-400 border border-green-600/30'
                        : `${accent.btnBg} ${accent.btnText} border ${accent.btnBorder}`
                }`}
            >
                {justExported ? (
                    <>
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        Downloaded!
                    </>
                ) : (
                    <>
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download CSV
                    </>
                )}
            </button>
        </div>
    );
}

// ── Main component ────────────────────────────────────────────────────────────

/**
 * ValidationExport
 *
 * Props
 * ─────
 * validatedRows   output of runValidation()
 * headers         string[]
 * columnTypes     { col: type }
 * config          { upload, uniqueCols, errorMessage }
 */
export default function ValidationExport({ validatedRows, headers, columnTypes, config }) {
    const [justExported, setJustExported] = useState(null);

    const cleanRows   = validatedRows.filter(r => r._status === 'ok');
    const issueRows   = validatedRows.filter(r => r._status !== 'ok');
    const baseName    = config.upload.filename.replace(/\.[^.]+$/, '');

    const applyTypes = (row) => {
        const out = {};
        headers.forEach(h => {
            out[h] = formatCellValue(row[h], columnTypes[h]) ?? String(row[h] ?? '');
        });
        return out;
    };

    const triggerExport = (type) => {
        let csvContent, filename;

        if (type === 'all') {
            const exportHeaders = [...headers, 'Validation_Status', 'Conflict_Row'];
            const rows = validatedRows.map(r => ({
                ...applyTypes(r),
                Validation_Status: r._status,
                Conflict_Row: r._conflictRow ?? '',
            }));
            csvContent = rowsToCSV(rows, exportHeaders);
            filename = `${baseName}_validated_all.csv`;

        } else if (type === 'clean') {
            const rows = cleanRows.map(applyTypes);
            csvContent = rowsToCSV(rows, headers);
            filename = `${baseName}_clean_only.csv`;

        } else if (type === 'issues') {
            const exportHeaders = [...headers, 'Validation_Status', 'Conflict_Row', 'Error_Message'];
            const rows = issueRows.map(r => ({
                ...applyTypes(r),
                Validation_Status: r._status,
                Conflict_Row: r._conflictRow ?? '',
                Error_Message: r._message ?? '',
            }));
            csvContent = rowsToCSV(rows, exportHeaders);
            filename = `${baseName}_issues.csv`;
        }

        downloadCSV(csvContent, filename);
        setJustExported(type);
        setTimeout(() => setJustExported(null), 2500);
    };

    return (
        <div className="p-6 max-w-2xl flex flex-col gap-6">

            {/* Header */}
            <div>
                <p className="text-white font-bold text-sm mb-1">Export Validated Data</p>
                <p className="text-gray-500 text-xs leading-relaxed">
                    Download your data as a CSV file. Choose what to include — the full
                    dataset with status labels, clean rows only, or just the problem rows
                    for review.
                </p>
            </div>

            {/* Export cards */}
            <ExportCard
                title="All Rows + Status"
                description="Every row with a Validation_Status column added (ok / original / duplicate) and the row number of any conflicting record."
                count={validatedRows.length}
                countLabel="total rows"
                accent={{
                    bg: 'bg-gray-900/60', border: 'border-gray-700',
                    iconBg: 'bg-gray-800', text: 'text-gray-200',
                    btnBg: 'bg-gray-800 hover:bg-gray-700', btnText: 'text-gray-200',
                    btnBorder: 'border-gray-600',
                }}
                icon={
                    <svg className="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 0v10" />
                    </svg>
                }
                onExport={() => triggerExport('all')}
                justExported={justExported === 'all'}
            />

            <ExportCard
                title="Clean Rows Only"
                description="Only the rows with no duplicates — a deduplicated, ready-to-use dataset. Safe to import into another system."
                count={cleanRows.length}
                countLabel="clean rows"
                accent={{
                    bg: 'bg-green-950/30', border: 'border-green-800/40',
                    iconBg: 'bg-green-900/40', text: 'text-green-300',
                    btnBg: 'bg-green-700/20 hover:bg-green-700/30', btnText: 'text-green-300',
                    btnBorder: 'border-green-700/40',
                }}
                icon={
                    <svg className="w-5 h-5 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                }
                onExport={() => triggerExport('clean')}
                justExported={justExported === 'clean'}
            />

            <ExportCard
                title="Issues Only"
                description="Only the flagged rows (originals with duplicates + duplicate rows), with an Error_Message column. Use this for review or reporting."
                count={issueRows.length}
                countLabel="issue rows"
                accent={{
                    bg: 'bg-red-950/30', border: 'border-red-800/40',
                    iconBg: 'bg-red-900/40', text: 'text-red-300',
                    btnBg: 'bg-red-700/20 hover:bg-red-700/30', btnText: 'text-red-300',
                    btnBorder: 'border-red-700/40',
                }}
                icon={
                    <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                }
                onExport={() => triggerExport('issues')}
                justExported={justExported === 'issues'}
            />

            {/* Info note */}
            <p className="text-gray-700 text-xs">
                All exports include a UTF-8 BOM so the file opens correctly in Microsoft Excel.
            </p>
        </div>
    );
}
