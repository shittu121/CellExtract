import React, { useState } from 'react';
import DataValidation from './validation/DataValidation';
import DataReport     from './report/DataReport';
import CustomReport   from './report/custom/CustomReport';
import DeltaReport    from './delta/DeltaReport';

// ── Use case registry ─────────────────────────────────────────────────────────
// To add a new use case: add an entry here + a branch in UseCasesView below.

const USE_CASES = [
    {
        id:          'validation',
        title:       'Data Validation',
        badge:       'Duplicate Detection',
        badgeColor:  'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
        iconBg:      'bg-indigo-500/10',
        accentHover: 'hover:border-indigo-500/50',
        arrowColor:  'text-indigo-400',
        description: 'Detect duplicate records using composite keys. Browse results by status, quick-lookup individual records, export clean data, and compare against a reference file.',
        features:    ['Duplicate detection', 'Quick lookup', 'Export clean / issues', 'Cross-file compare'],
        icon: (
            <svg className="w-7 h-7 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
    },
    {
        id:          'custom',
        title:       'Custom Report',
        badge:       'Word Export',
        badgeColor:  'bg-purple-500/15 text-purple-300 border-purple-500/30',
        iconBg:      'bg-purple-500/10',
        accentHover: 'hover:border-purple-500/50',
        arrowColor:  'text-purple-400',
        description: 'Write reports using your own words and embed live data from any uploaded file. Pick from 9 built-in templates, apply your company branding, and export to Word — fully offline.',
        features:    ['9 pre-built templates', 'Company branding & logo', 'Data embedding + filters', 'Pre-export validation'],
        icon: (
            <svg className="w-7 h-7 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
        ),
    },
    {
        id:          'report',
        title:       'Generate Report',
        badge:       'Data Insights',
        badgeColor:  'bg-orange-500/15 text-orange-300 border-orange-500/30',
        iconBg:      'bg-orange-500/10',
        accentHover: 'hover:border-orange-500/50',
        arrowColor:  'text-orange-400',
        description: 'Generate a column-by-column statistics report from any uploaded file. Spot data quality issues, see frequency distributions, and export the report as CSV.',
        features:    ['Completeness score', 'Column type detection', 'Top value frequency', 'Export report CSV'],
        icon: (
            <svg className="w-7 h-7 text-orange-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
        ),
    },
    {
        id:          'delta',
        title:       'Change / Delta Report',
        badge:       'Diff Tracking',
        badgeColor:  'bg-teal-500/15 text-teal-300 border-teal-500/30',
        iconBg:      'bg-teal-500/10',
        accentHover: 'hover:border-teal-500/50',
        arrowColor:  'text-teal-400',
        description: 'Compare two versions of the same dataset. See exactly which rows were added, removed, or changed — down to individual cell level. Export a Word report highlighting every difference.',
        features:    ['Row-level diff', 'Added / Removed / Changed', 'Cell-level highlights', 'Export to Word'],
        icon: (
            <svg className="w-7 h-7 text-teal-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
        ),
    },
];

// ── Card component ────────────────────────────────────────────────────────────

function UseCaseCard({ uc, onSelect }) {
    return (
        <div
            onClick={() => onSelect(uc.id)}
            className={`group flex flex-col gap-4 rounded-2xl border border-gray-700 bg-gray-900 p-6 cursor-pointer transition-all ${uc.accentHover} hover:bg-gray-900/80`}
        >
            {/* Icon + badge */}
            <div className="flex items-start justify-between gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${uc.iconBg}`}>
                    {uc.icon}
                </div>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${uc.badgeColor}`}>
                    {uc.badge}
                </span>
            </div>

            {/* Title + description */}
            <div className="flex-1">
                <h3 className="font-bold text-base text-white mb-1.5">{uc.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{uc.description}</p>
            </div>

            {/* Feature chips */}
            <div className="flex flex-wrap gap-1.5">
                {uc.features.map(f => (
                    <span key={f} className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-500 border border-gray-700">
                        {f}
                    </span>
                ))}
            </div>

            {/* CTA arrow */}
            <div className={`flex items-center gap-1.5 text-xs font-semibold group-hover:gap-2.5 transition-all ${uc.arrowColor}`}>
                <span>Get Started</span>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
            </div>
        </div>
    );
}

// ── Main view ─────────────────────────────────────────────────────────────────

export default function UseCasesView() {
    const [activeUseCase, setActiveUseCase] = useState(null);

    if (activeUseCase === 'validation') {
        return (
            <div className="flex flex-col h-full overflow-hidden">
                <DataValidation onBack={() => setActiveUseCase(null)} />
            </div>
        );
    }
    if (activeUseCase === 'report') {
        return (
            <div className="flex flex-col h-full overflow-hidden">
                <DataReport
                    onBack={() => setActiveUseCase(null)}
                    onGoToCustomReport={() => setActiveUseCase('custom')}
                />
            </div>
        );
    }
    if (activeUseCase === 'custom') {
        return (
            <div className="flex flex-col h-full overflow-hidden">
                <CustomReport onBack={() => setActiveUseCase(null)} />
            </div>
        );
    }
    if (activeUseCase === 'delta') {
        return (
            <div className="flex flex-col h-full overflow-hidden">
                <DeltaReport onBack={() => setActiveUseCase(null)} />
            </div>
        );
    }

    // ── Grid ──────────────────────────────────────────────────────────────────
    return (
        <div className="flex flex-col h-full overflow-hidden">
            <div className="shrink-0 px-8 py-6 border-b border-gray-800 bg-gray-950">
                <div className="flex items-center gap-3 mb-1">
                    <svg className="w-5 h-5 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                    </svg>
                    <h1 className="text-xl font-bold text-white">Use Cases</h1>
                </div>
                <p className="text-gray-500 text-sm">
                    Apply powerful data workflows to your uploaded files. Select a use case to get started.
                </p>
            </div>

            <div className="flex-1 overflow-y-auto px-8 py-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 max-w-6xl">
                    {USE_CASES.map(uc => (
                        <UseCaseCard key={uc.id} uc={uc} onSelect={setActiveUseCase} />
                    ))}
                </div>
            </div>
        </div>
    );
}
