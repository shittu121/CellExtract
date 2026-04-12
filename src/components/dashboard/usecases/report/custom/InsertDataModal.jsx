import React, { useState, useEffect } from 'react';
import FilterBuilder from './FilterBuilder';
import { applyFilters, describeFilters } from './filterLogic';

const STEPS = ['Pick file', 'Choose data', 'Filter (optional)', 'Preview'];

/**
 * InsertDataModal
 * Step-by-step wizard for inserting a data block.
 * Users never type any code — everything is dropdowns and clicks.
 *
 * Props:
 *   uploads      Array<{ id, filename, headers, row_count }>
 *   uploadsData  { [alias]: { headers, rows } }
 *   onRequestLoad (upload) => void
 *   onInsert     (blockConfig) => void
 *   onClose      () => void
 */
export default function InsertDataModal({ uploads, uploadsData, onRequestLoad, onInsert, onClose }) {
    const [step, setStep] = useState(0);
    const [selectedUpload, setSelectedUpload] = useState(null);
    const [dataType, setDataType] = useState('values'); // 'values' | 'table'
    const [selectedColumn, setSelectedColumn] = useState('');
    const [selectedColumns, setSelectedColumns] = useState([]); // for table
    const [filters, setFilters] = useState([]);

    // When upload selected, request its rows if not loaded
    useEffect(() => {
        if (selectedUpload) {
            const alias = selectedUpload.filename.replace(/\.[^.]+$/, '');
            if (!uploadsData[alias]) onRequestLoad(selectedUpload);
        }
    }, [selectedUpload]);

    const alias = selectedUpload?.filename.replace(/\.[^.]+$/, '');
    const docData = alias ? uploadsData[alias] : null;
    const headers = docData?.headers || selectedUpload?.headers || [];
    const allRows = docData?.rows || [];
    const filteredRows = applyFilters(allRows, filters);

    // Preview data
    const previewRows = filteredRows.slice(0, 5);
    const previewCols = dataType === 'values'
        ? [selectedColumn].filter(Boolean)
        : (selectedColumns.length > 0 ? selectedColumns : headers);

    const filterDesc = describeFilters(filters);

    const canProceed = [
        true,                                   // step 0: always (pick file)
        selectedUpload != null,                  // step 1: file selected
        dataType === 'values' ? !!selectedColumn : selectedColumns.length > 0, // step 2
        true,                                   // step 3: filter optional
    ];

    const handleInsert = () => {
        onInsert({
            upload: selectedUpload,
            alias,
            dataType,
            column: dataType === 'values' ? selectedColumn : null,
            columns: dataType === 'table' ? (selectedColumns.length > 0 ? selectedColumns : headers) : null,
            filters,
            rows: filteredRows,
            headers,
        });
    };

    const toggleTableCol = (col) => {
        setSelectedColumns(prev =>
            prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">

                {/* Header */}
                <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-white">Insert Data</h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Step {step + 1} of {STEPS.length} — {STEPS[step]}
                        </p>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition p-1">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Step indicator */}
                <div className="shrink-0 px-6 py-3 flex items-center gap-2">
                    {STEPS.map((s, i) => (
                        <React.Fragment key={s}>
                            <div className={`flex items-center gap-1.5 text-xs font-medium transition ${i === step ? 'text-orange-400' : i < step ? 'text-green-400' : 'text-gray-600'}`}>
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${i === step ? 'bg-orange-500/20 border-orange-500 text-orange-300' : i < step ? 'bg-green-500/20 border-green-500 text-green-400' : 'border-gray-700 text-gray-600'}`}>
                                    {i < step ? '✓' : i + 1}
                                </div>
                                <span className="hidden sm:inline">{s}</span>
                            </div>
                            {i < STEPS.length - 1 && <div className={`flex-1 h-px ${i < step ? 'bg-green-700' : 'bg-gray-800'}`} />}
                        </React.Fragment>
                    ))}
                </div>

                {/* Step content */}
                <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">

                    {/* ── Step 0: Pick file ── */}
                    {step === 0 && (
                        <div className="space-y-3">
                            <p className="text-sm text-gray-400">Which file do you want to pull data from?</p>
                            {uploads.length === 0 ? (
                                <p className="text-gray-600 text-sm">No uploads found. Upload a file first.</p>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {uploads.map(u => (
                                        <button
                                            key={u.id}
                                            onClick={() => { setSelectedUpload(u); setSelectedColumn(''); setSelectedColumns([]); setFilters([]); }}
                                            className={`text-left p-4 rounded-xl border transition ${selectedUpload?.id === u.id ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'}`}
                                        >
                                            <div className="flex items-center gap-2 mb-1">
                                                <svg className="w-4 h-4 text-orange-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                <span className="text-sm font-semibold text-white truncate">{u.filename}</span>
                                            </div>
                                            {u.sheet_name && (
                                                <p className="text-xs text-orange-400/80 mb-0.5">
                                                    Sheet: {u.sheet_name}
                                                </p>
                                            )}
                                            <p className="text-xs text-gray-500">
                                                {u.row_count} rows · {(u.headers || []).length} columns
                                            </p>
                                            <p className="text-xs text-gray-600 mt-0.5 truncate">
                                                {(u.headers || []).slice(0, 4).join(', ')}{(u.headers || []).length > 4 ? '…' : ''}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── Step 1: Choose data type ── */}
                    {step === 1 && selectedUpload && (
                        <div className="space-y-4">
                            <p className="text-sm text-gray-400">
                                What do you want from <span className="text-white font-semibold">{selectedUpload.filename}</span>
                                {selectedUpload.sheet_name && (
                                    <span className="text-orange-400"> · Sheet: {selectedUpload.sheet_name}</span>
                                )}?
                            </p>

                            {/* Data type */}
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => setDataType('values')}
                                    className={`p-4 rounded-xl border text-left transition ${dataType === 'values' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'}`}
                                >
                                    <div className="text-xl mb-1">📋</div>
                                    <p className="text-sm font-semibold text-white">Values from a column</p>
                                    <p className="text-xs text-gray-500 mt-0.5">List all entries from one column</p>
                                </button>
                                <button
                                    onClick={() => setDataType('table')}
                                    className={`p-4 rounded-xl border text-left transition ${dataType === 'table' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'}`}
                                >
                                    <div className="text-xl mb-1">📊</div>
                                    <p className="text-sm font-semibold text-white">Data table</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Show multiple columns as a table</p>
                                </button>
                            </div>

                            {/* Column picker */}
                            {dataType === 'values' && (
                                <div>
                                    <p className="text-xs text-gray-500 mb-2 font-medium">Which column?</p>
                                    <div className="flex flex-wrap gap-2">
                                        {headers.map(h => (
                                            <button
                                                key={h}
                                                onClick={() => setSelectedColumn(h)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${selectedColumn === h ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-600 text-gray-300 hover:border-orange-500/50 hover:text-orange-300 bg-gray-800'}`}
                                            >
                                                {h}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {dataType === 'table' && (
                                <div>
                                    <p className="text-xs text-gray-500 mb-2 font-medium">
                                        Which columns? <span className="text-gray-600">(leave all unselected for all columns)</span>
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {headers.map(h => (
                                            <button
                                                key={h}
                                                onClick={() => toggleTableCol(h)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${selectedColumns.includes(h) ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-600 text-gray-300 hover:border-orange-500/50 hover:text-orange-300 bg-gray-800'}`}
                                            >
                                                {h}
                                            </button>
                                        ))}
                                    </div>
                                    {selectedColumns.length === 0 && (
                                        <p className="text-xs text-gray-600 mt-1">All {headers.length} columns will be shown.</p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── Step 2: Filter ── */}
                    {step === 2 && (
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-gray-400 mb-1">
                                    Do you want to filter which rows are included?
                                </p>
                                <p className="text-xs text-gray-600">Skip this step to include all rows.</p>
                            </div>
                            <FilterBuilder headers={headers} filters={filters} onChange={setFilters} />
                            {filters.length > 0 && allRows.length > 0 && (
                                <div className="bg-gray-800 rounded-lg px-4 py-2.5 text-xs text-gray-400">
                                    <span className="text-white font-semibold">{filteredRows.length}</span> of {allRows.length} rows match your filter
                                    {docData ? '' : <span className="text-yellow-500 ml-2">(loading rows…)</span>}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── Step 3: Preview ── */}
                    {step === 3 && (
                        <div className="space-y-4">
                            <div className="bg-gray-800 rounded-xl p-4 space-y-1">
                                <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Summary</p>
                                <p className="text-sm text-white font-medium">
                                    {dataType === 'values'
                                        ? `Column "${selectedColumn}" from ${selectedUpload?.filename}`
                                        : `Table from ${selectedUpload?.filename}`}
                                    {selectedUpload?.sheet_name && (
                                        <span className="text-orange-400 font-normal"> · Sheet: {selectedUpload.sheet_name}</span>
                                    )}
                                </p>
                                {filterDesc && (
                                    <p className="text-xs text-orange-300">{filterDesc}</p>
                                )}
                                <p className="text-xs text-gray-400">
                                    {!docData
                                        ? 'Loading rows…'
                                        : `${filteredRows.length} row${filteredRows.length !== 1 ? 's' : ''} will be shown`
                                    }
                                </p>
                            </div>

                            {/* Data preview */}
                            {docData && (
                                <div>
                                    <p className="text-xs text-gray-500 mb-2">Preview (first 5 rows)</p>
                                    <div className="overflow-x-auto rounded-xl border border-gray-700">
                                        <table className="w-full text-xs border-collapse">
                                            <thead>
                                                <tr>
                                                    {previewCols.map(c => (
                                                        <th key={c} className="bg-orange-500/20 text-orange-300 font-semibold px-3 py-2 text-left whitespace-nowrap border-b border-gray-700">
                                                            {c}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {previewRows.length === 0 ? (
                                                    <tr><td colSpan={previewCols.length} className="px-3 py-4 text-center text-gray-500">No rows match your filter.</td></tr>
                                                ) : (
                                                    previewRows.map((row, i) => (
                                                        <tr key={i} className={i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-800/40'}>
                                                            {previewCols.map(c => (
                                                                <td key={c} className="px-3 py-1.5 text-gray-300 border-b border-gray-800 whitespace-nowrap max-w-45 truncate">
                                                                    {row[c] ?? '—'}
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                        {filteredRows.length > 5 && (
                                            <div className="px-3 py-2 text-xs text-gray-600 bg-gray-900 border-t border-gray-700">
                                                + {filteredRows.length - 5} more rows in the full report
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shrink-0 px-6 py-4 border-t border-gray-800 flex items-center justify-between">
                    <button
                        onClick={() => step === 0 ? onClose() : setStep(s => s - 1)}
                        className="text-sm text-gray-400 hover:text-white transition px-4 py-2 rounded-lg hover:bg-gray-800"
                    >
                        {step === 0 ? 'Cancel' : '← Back'}
                    </button>

                    {step < STEPS.length - 1 ? (
                        <button
                            onClick={() => setStep(s => s + 1)}
                            disabled={!canProceed[step]}
                            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-6 py-2 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Next →
                        </button>
                    ) : (
                        <button
                            onClick={handleInsert}
                            className="bg-green-600 hover:bg-green-500 text-white text-sm font-semibold px-6 py-2 rounded-xl transition"
                        >
                            Insert into report
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
