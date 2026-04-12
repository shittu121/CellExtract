import React, { useState } from 'react';
import { lookupKey } from './validationLogic';
import { formatCellValue } from '../../../../lib/formatCell';

/**
 * ValidationLookup
 *
 * Lets the user type values for each unique column and instantly see
 * whether that combination exists in the dataset and whether it has issues.
 *
 * Props
 * ─────
 * validatedRows  {object[]}  full output of runValidation()
 * uniqueCols     {string[]}  columns used as the composite key
 * errorMessage   {string}    the user's error message template
 */
export default function ValidationLookup({ validatedRows, uniqueCols, errorMessage, headers = [], columnTypes = {} }) {
    const [inputs, setInputs] = useState(() =>
        Object.fromEntries(uniqueCols.map(c => [c, '']))
    );
    // Store result directly in state so every submit always produces a fresh lookup
    const [result, setResult] = useState(null);

    const setField = (col, value) => {
        setInputs(prev => ({ ...prev, [col]: value }));
        setResult(null); // clear stale result when input changes
    };

    const allFilled = uniqueCols.every(c => inputs[c].trim() !== '');

    const handleSearch = (e) => {
        e.preventDefault();
        setResult(lookupKey(validatedRows, inputs, uniqueCols));
    };

    const handleClear = () => {
        setInputs(Object.fromEntries(uniqueCols.map(c => [c, ''])));
        setResult(null);
    };

    // Derive display label from result
    const resultLabel = (() => {
        if (!result) return null;
        if (result.matches.length === 0) return { type: 'not_found', text: 'No matching record found in this dataset.' };
        if (!result.hasIssue)            return { type: 'ok',        text: 'Record found — no duplicates. This record is unique.' };
        const dupeCount = result.matches.filter(r => r._status === 'duplicate').length;
        const origCount = result.matches.filter(r => r._status === 'original').length;
        if (dupeCount > 0 && origCount > 0)
            return { type: 'error', text: `⚠ ${origCount} original + ${dupeCount} duplicate(s) found.` };
        if (origCount > 0)
            return { type: 'warn', text: `⚠ This is the original record. It has ${result.matches.length - 1} duplicate(s).` };
        return { type: 'error', text: `✕ ${dupeCount} duplicate(s) found for this combination.` };
    })();

    return (
        <div className="flex flex-col gap-6 p-6 max-w-2xl mx-auto w-full">

            {/* Instructions */}
            <div className="bg-indigo-950/50 border border-indigo-800/50 rounded-xl px-5 py-4">
                <p className="text-indigo-200 font-semibold text-sm mb-1">Quick Lookup</p>
                <p className="text-indigo-400 text-xs leading-relaxed">
                    Enter values for the unique fields below to instantly check whether that record already
                    exists and whether it has any validation issues.
                </p>
            </div>

            {/* Input form */}
            <form onSubmit={handleSearch} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {uniqueCols.map(col => (
                        <div key={col}>
                            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                                {col}
                            </label>
                            <input
                                type="text"
                                value={inputs[col]}
                                onChange={e => setField(col, e.target.value)}
                                placeholder={`Enter ${col}…`}
                                className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition placeholder-gray-600"
                            />
                        </div>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="submit"
                        disabled={!allFilled}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-5 py-2 rounded-lg transition"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        Check Record
                    </button>
                    {result !== null && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="text-gray-400 hover:text-white text-sm px-3 py-2 rounded-lg hover:bg-gray-800 transition"
                        >
                            Clear
                        </button>
                    )}
                </div>
            </form>

            {/* Result card */}
            {result && resultLabel && (
                <div className={`rounded-xl border flex flex-col gap-0 overflow-hidden transition-all ${
                    resultLabel.type === 'ok'        ? 'border-green-700/50' :
                    resultLabel.type === 'not_found' ? 'border-gray-700' :
                    resultLabel.type === 'warn'      ? 'border-amber-700/50' :
                                                       'border-red-700/50'
                }`}>
                    {/* ── Status banner ── */}
                    <div className={`flex items-center gap-3 px-5 py-4 ${
                        resultLabel.type === 'ok'        ? 'bg-green-950/50' :
                        resultLabel.type === 'not_found' ? 'bg-gray-800/60' :
                        resultLabel.type === 'warn'      ? 'bg-amber-950/50' :
                                                           'bg-red-950/50'
                    }`}>
                        <span className="text-xl leading-none shrink-0">
                            {resultLabel.type === 'ok' ? '✅' :
                             resultLabel.type === 'not_found' ? '🔍' :
                             resultLabel.type === 'warn' ? '⚠️' : '❌'}
                        </span>
                        <div className="flex-1 min-w-0">
                            <p className={`font-bold text-sm ${
                                resultLabel.type === 'ok'        ? 'text-green-300' :
                                resultLabel.type === 'not_found' ? 'text-gray-300' :
                                resultLabel.type === 'warn'      ? 'text-amber-300' : 'text-red-300'
                            }`}>
                                {resultLabel.text}
                            </p>
                            {result.matches.length > 0 && (
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {result.matches.length} matching row{result.matches.length !== 1 ? 's' : ''} found in dataset
                                </p>
                            )}
                        </div>
                    </div>

                    {/* ── Single clean match — full record detail ── */}
                    {resultLabel.type === 'ok' && result.matches.length === 1 && (() => {
                        const row = result.matches[0];
                        const displayCols = headers.length > 0 ? headers : Object.keys(row).filter(k => !k.startsWith('_'));
                        return (
                            <div className="bg-gray-900/60 px-5 py-4 flex flex-col gap-4">
                                {/* Row number pill */}
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Record details</span>
                                    <span className="text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20 rounded-full px-2 py-0.5">
                                        Row {row._rowNum}
                                    </span>
                                    <span className="text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20 rounded-full px-2 py-0.5">
                                        Clean · Unique
                                    </span>
                                </div>

                                {/* All field values as a grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {displayCols.map(col => {
                                        const raw = row[col];
                                        const display = formatCellValue(raw, columnTypes[col]) ?? '—';
                                        const isKey = uniqueCols.includes(col);
                                        return (
                                            <div key={col} className={`flex flex-col gap-0.5 rounded-lg px-3 py-2.5 border ${
                                                isKey
                                                    ? 'bg-green-950/30 border-green-800/40'
                                                    : 'bg-gray-800/50 border-gray-700/50'
                                            }`}>
                                                <span className={`text-[10px] font-bold uppercase tracking-wide truncate ${
                                                    isKey ? 'text-green-500' : 'text-gray-500'
                                                }`}>
                                                    {col}{isKey ? ' ✦' : ''}
                                                </span>
                                                <span className="text-sm text-white font-medium truncate" title={display}>
                                                    {display}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>

                                <p className="text-xs text-gray-600">
                                    ✦ Highlighted fields are part of the unique key used for validation.
                                </p>
                            </div>
                        );
                    })()}

                    {/* ── Error message for duplicate/original ── */}
                    {(resultLabel.type === 'error' || resultLabel.type === 'warn') && (
                        <div className="px-5 py-3 bg-gray-900/40 border-t border-gray-800">
                            <p className="text-xs text-gray-400 leading-relaxed">
                                {result.matches.find(r => r._message)?.['_message'] ?? errorMessage}
                            </p>
                        </div>
                    )}

                    {/* ── Multi-row breakdown (issues or multiple matches) ── */}
                    {result.matches.length > 0 && resultLabel.type !== 'ok' && (
                        <div className="px-5 py-4 bg-gray-900/30 border-t border-gray-800 flex flex-col gap-2">
                            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">
                                All matching rows
                            </p>
                            {result.matches.map((row, i) => {
                                const badgeCfg =
                                    row._status === 'ok'       ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                                    row._status === 'original' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                                                 'bg-red-500/10 text-red-400 border-red-500/20';
                                const label = row._status === 'ok' ? 'Clean' : row._status === 'original' ? 'Original' : 'Duplicate';
                                return (
                                    <div key={i} className="flex items-center gap-3 bg-gray-900 rounded-lg px-3 py-2 border border-gray-800 flex-wrap">
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badgeCfg}`}>{label}</span>
                                        <span className="text-gray-500 text-xs font-mono shrink-0">Row {row._rowNum}</span>
                                        {uniqueCols.map(col => {
                                            const display = formatCellValue(row[col], columnTypes[col]) ?? String(row[col] ?? '—');
                                            return (
                                                <span key={col} className="text-gray-300 text-xs">
                                                    <span className="text-gray-600">{col}: </span>
                                                    {display}
                                                </span>
                                            );
                                        })}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
