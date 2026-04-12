import React, { useState, useMemo, useEffect } from 'react';
import { getStats } from './validationLogic';
import ValidationTable from './ValidationTable';
import ValidationLookup from './ValidationLookup';
import ValidationExport from './ValidationExport';
import ValidationCompare from './ValidationCompare';
import { authFetch, getErrorMessage } from '../../../../lib/api';

const TABS = [
    { id: 'all',     label: 'All Rows'      },
    { id: 'issues',  label: 'Issues'         },
    { id: 'clean',   label: 'Clean Only'    },
    { id: 'lookup',  label: 'Quick Lookup'  },
    { id: 'export',  label: 'Export'         },
    { id: 'compare', label: 'Compare File'  },
];

/**
 * ValidationResults
 *
 * Step 2 of the Data Validation flow.
 *
 * Props
 * ─────
 * config              { upload, uniqueCols, errorMessage }
 * validatedRows       output of runValidation()
 * onBack()            → go back to setup
 * onBackToUseCases()  → go back to use-case selector
 */
export default function ValidationResults({ config, validatedRows, onBack, onBackToUseCases }) {
    const [activeTab,   setActiveTab]   = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [allUploads,  setAllUploads]  = useState([]);

    const stats       = useMemo(() => getStats(validatedRows), [validatedRows]);
    const headers     = config.upload.headers ?? [];
    const columnTypes = config.upload.meta?.column_types ?? {};

    // Fetch all uploads once so Compare tab can pick a reference file
    useEffect(() => {
        authFetch('/api/uploads?page=1&page_size=200')
            .then(r => r.json())
            .then(j => setAllUploads(j.data?.items ?? []))
            .catch(err => setAllUploads([])); // silently degrade — Compare tab will show empty list
    }, []);

    // ── filtered rows for table tabs ──────────────────────────────────────────
    const filteredRows = useMemo(() => {
        let rows = validatedRows;
        if (activeTab === 'issues') rows = rows.filter(r => r._status !== 'ok');
        if (activeTab === 'clean')  rows = rows.filter(r => r._status === 'ok');
        if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase();
            rows = rows.filter(row => headers.some(col => String(row[col] ?? '').toLowerCase().includes(q)));
        }
        return rows;
    }, [validatedRows, activeTab, searchQuery, headers]);

    const TABLE_TABS = new Set(['all', 'issues', 'clean']);

    const tabsWithCounts = TABS.map(t => {
        if (t.id === 'issues') return { ...t, count: stats.issueCount };
        if (t.id === 'clean')  return { ...t, count: stats.ok };
        if (t.id === 'all')    return { ...t, count: stats.total };
        return t;
    });

    const switchTab = (id) => { setActiveTab(id); setSearchQuery(''); };

    return (
        <div className="flex flex-col h-full overflow-hidden">

            {/* ── Header ───────────────────────────────────────────────────── */}
            <div className="shrink-0 px-6 py-4 border-b border-gray-800 bg-gray-950">
                <div className="flex items-center gap-3 flex-wrap">
                    <button onClick={onBack} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1.5">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                        Reconfigure
                    </button>
                    <span className="text-gray-700">/</span>
                    <div className="flex-1 min-w-0">
                        <h2 className="text-base font-bold text-white truncate">
                            Validation Results — {config.upload.filename}
                            {config.upload.sheet_name && (
                                <span className="text-gray-500 font-normal text-sm ml-2">({config.upload.sheet_name})</span>
                            )}
                        </h2>
                        <p className="text-gray-500 text-xs mt-0.5">
                            Unique fields: <span className="text-indigo-300 font-medium">{config.uniqueCols.join(', ')}</span>
                        </p>
                    </div>
                    <button onClick={onBackToUseCases} className="text-gray-500 hover:text-gray-300 text-xs transition px-2 py-1 rounded hover:bg-gray-800">
                        ← Use Cases
                    </button>
                </div>
            </div>

            {/* ── Stats bar ────────────────────────────────────────────────── */}
            <div className="shrink-0 px-6 py-3 border-b border-gray-800 bg-gray-900/50 flex items-center gap-4 flex-wrap">
                <StatPill label="Total Rows"              value={stats.total}     color="text-gray-300"  />
                <Divider />
                <StatPill label="Clean"                   value={stats.ok}        color="text-green-400" />
                <Divider />
                <StatPill label="Originals w/ Duplicates" value={stats.original}  color="text-amber-400" />
                <Divider />
                <StatPill label="Duplicates"              value={stats.duplicate} color="text-red-400"   />
                <Divider />
                {stats.issueCount > 0 ? (
                    <span className="text-xs bg-red-500/10 border border-red-500/25 text-red-400 rounded-full px-3 py-1 font-semibold">
                        ⚠ {stats.issueCount} row{stats.issueCount !== 1 ? 's' : ''} with issues
                    </span>
                ) : (
                    <span className="text-xs bg-green-500/10 border border-green-500/25 text-green-400 rounded-full px-3 py-1 font-semibold">
                        ✓ All rows are unique
                    </span>
                )}
            </div>

            {/* ── Tabs + Search ─────────────────────────────────────────────── */}
            <div className="shrink-0 px-5 pt-3 pb-0 border-b border-gray-800 bg-gray-900/30 flex items-end justify-between gap-4 overflow-x-auto">
                <div className="flex items-end gap-0.5 shrink-0">
                    {tabsWithCounts.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => switchTab(tab.id)}
                            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border border-b-0 transition flex items-center gap-1.5 whitespace-nowrap ${
                                activeTab === tab.id
                                    ? 'bg-gray-950 border-gray-700 text-white'
                                    : 'bg-gray-900 border-transparent text-gray-500 hover:text-gray-300'
                            }`}
                        >
                            {tab.label}
                            {tab.count !== undefined && (
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                                    activeTab === tab.id
                                        ? tab.id === 'issues' && tab.count > 0 ? 'bg-red-500/20 text-red-400' : 'bg-gray-800 text-gray-400'
                                        : 'bg-gray-800 text-gray-600'
                                }`}>
                                    {tab.count.toLocaleString()}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {TABLE_TABS.has(activeTab) && (
                    <div className="relative mb-1 shrink-0">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search rows…"
                            className="bg-gray-800 border border-gray-700 text-gray-300 text-xs pl-8 pr-3 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 w-44 transition placeholder-gray-600"
                        />
                    </div>
                )}
            </div>

            {/* ── Content ──────────────────────────────────────────────────── */}
            <div className="flex-1 overflow-hidden flex flex-col bg-gray-950">
                {TABLE_TABS.has(activeTab) && (
                    <ValidationTable
                        rows={filteredRows}
                        headers={headers}
                        searchQuery={searchQuery}
                        columnTypes={columnTypes}
                    />
                )}
                {activeTab === 'lookup' && (
                    <div className="flex-1 overflow-y-auto">
                        <ValidationLookup
                            validatedRows={validatedRows}
                            uniqueCols={config.uniqueCols}
                            errorMessage={config.errorMessage}
                            headers={headers}
                            columnTypes={columnTypes}
                        />
                    </div>
                )}
                {activeTab === 'export' && (
                    <div className="flex-1 overflow-y-auto">
                        <ValidationExport
                            validatedRows={validatedRows}
                            headers={headers}
                            columnTypes={columnTypes}
                            config={config}
                        />
                    </div>
                )}
                {activeTab === 'compare' && (
                    <div className="flex-1 overflow-y-auto">
                        <ValidationCompare
                            validatedRows={validatedRows}
                            uniqueCols={config.uniqueCols}
                            allUploads={allUploads}
                            currentUploadId={config.upload.id}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}

function StatPill({ label, value, color }) {
    return (
        <div className="text-center">
            <p className={`font-bold text-base ${color}`}>{value.toLocaleString()}</p>
            <p className="text-gray-600 text-[10px] mt-0.5">{label}</p>
        </div>
    );
}

function Divider() {
    return <div className="w-px h-6 bg-gray-700" />;
}
