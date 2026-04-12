import React from 'react';

const DocIcon = () => (
    <svg className="w-3.5 h-3.5 text-orange-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
);
const ColIcon = () => (
    <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
    </svg>
);
const TableIcon = () => (
    <svg className="w-3.5 h-3.5 text-indigo-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M10 3v18M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" />
    </svg>
);

/**
 * TagAutocomplete
 *
 * Floating dropdown for @mention autocomplete in the report editor.
 *
 * Props:
 *   atMode       { stage: 'doc'|'col', query, docname? } | null
 *   docNames     string[]  — available document aliases
 *   columns      string[]  — columns of the selected doc (stage='col')
 *   onSelectDoc  (docname) => void
 *   onSelectField (field)  => void  — column name, 'table', or 'all'
 */
export default function TagAutocomplete({ atMode, docNames, columns, onSelectDoc, onSelectField }) {
    if (!atMode) return null;

    const q = (atMode.query || '').toLowerCase();

    const items = atMode.stage === 'doc'
        ? docNames.filter(d => !q || d.toLowerCase().includes(q))
        : [
            { id: 'all',   label: 'all columns (full table)',  accent: 'text-green-300',  icon: <TableIcon /> },
            { id: 'table', label: 'table (pick columns)',      accent: 'text-indigo-300', icon: <TableIcon /> },
            ...(columns || [])
                .filter(c => !q || c.toLowerCase().includes(q))
                .map(c => ({ id: c, label: c, accent: 'text-gray-200', icon: <ColIcon /> })),
        ];

    if (!items.length) return null;

    return (
        <div className="absolute z-50 left-0 bottom-full mb-1 bg-gray-900 border border-gray-600 rounded-xl shadow-2xl overflow-hidden w-64">
            <div className="px-3 py-1.5 border-b border-gray-800 text-[10px] text-gray-500 uppercase tracking-widest font-semibold">
                {atMode.stage === 'doc'
                    ? `📄 Select document${q ? ` — "${q}"` : ''}`
                    : `🔣 Select field — ${atMode.docname}`
                }
            </div>
            <div className="max-h-52 overflow-y-auto">
                {atMode.stage === 'doc'
                    ? items.map(name => (
                        <button
                            key={name}
                            onMouseDown={e => { e.preventDefault(); onSelectDoc(name); }}
                            className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-orange-500/15 hover:text-orange-200 transition flex items-center gap-2"
                        >
                            <DocIcon /> {name}
                        </button>
                    ))
                    : items.map(item => (
                        <button
                            key={item.id}
                            onMouseDown={e => { e.preventDefault(); onSelectField(item.id); }}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-800 transition flex items-center gap-2"
                        >
                            {item.icon}
                            <span className={item.accent}>{item.label}</span>
                        </button>
                    ))
                }
            </div>
            <div className="px-3 py-1 border-t border-gray-800 text-[10px] text-gray-600">
                Click to insert · Esc to dismiss
            </div>
        </div>
    );
}
