import React, { useState } from 'react';
import { REPORT_TEMPLATES } from './reportTemplates';

// ── Icons ──────────────────────────────────────────────────────────────────────

function IconHealth() {
    return (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
    );
}
function IconDocument() {
    return (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
    );
}
function IconMeeting() {
    return (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    );
}
function IconAudit() {
    return (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
    );
}
function IconBlank() {
    return (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="4" y="3" width="16" height="18" rx="2" />
        </svg>
    );
}

const ICON_MAP = {
    health: <IconHealth />,
    document: <IconDocument />,
    meeting: <IconMeeting />,
    audit: <IconAudit />,
};

const CATEGORY_COLORS = {
    'Government / HR': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    'Business':        'bg-orange-500/20 text-orange-300 border-orange-500/30',
    'Administrative':  'bg-purple-500/20 text-purple-300 border-purple-500/30',
    'Compliance':      'bg-green-500/20 text-green-300 border-green-500/30',
};

// ── Template Card ──────────────────────────────────────────────────────────────

function TemplateCard({ template, selected, onSelect }) {
    const blockCount = template.blocks.filter(b => !b.html?.includes('⊕')).length;
    const hintCount  = template.blocks.filter(b => b.html?.includes('⊕')).length;
    return (
        <button
            onClick={() => onSelect(template)}
            className={`text-left p-4 rounded-xl border transition w-full ${
                selected
                    ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500'
                    : 'border-gray-700 bg-gray-800 hover:border-gray-500 hover:bg-gray-750'
            }`}
        >
            <div className="flex items-start gap-3">
                <div className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                    selected ? 'bg-orange-500 text-white' : 'bg-gray-700 text-gray-300'
                }`}>
                    {ICON_MAP[template.icon] || <IconBlank />}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white leading-snug">{template.name}</p>
                    <span className={`inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[template.category] || 'bg-gray-700 text-gray-400 border-gray-600'}`}>
                        {template.category}
                    </span>
                    <p className="text-xs text-gray-400 mt-1.5 leading-snug">{template.description}</p>
                    <p className="text-[10px] text-gray-600 mt-2">
                        {blockCount} text section{blockCount !== 1 ? 's' : ''}
                        {hintCount > 0 && ` · ${hintCount} data slot${hintCount !== 1 ? 's' : ''}`}
                    </p>
                </div>
                {selected && (
                    <div className="shrink-0 w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                )}
            </div>
        </button>
    );
}

// ── Preview Panel ──────────────────────────────────────────────────────────────

function TemplatePreview({ template }) {
    if (!template) {
        return (
            <div className="flex-1 flex items-center justify-center text-gray-600 text-sm italic">
                Select a template to preview its structure
            </div>
        );
    }

    return (
        <div className="flex-1 overflow-y-auto bg-white rounded-xl border border-gray-200 p-6" style={{ fontFamily: 'Calibri, Arial, sans-serif', fontSize: '10pt', lineHeight: 1.5 }}>
            <p className="text-[10px] text-gray-400 bg-gray-50 border border-gray-200 rounded px-2 py-1 mb-4 text-center">
                Preview — editable after loading
            </p>
            {template.blocks.map((block, i) => (
                <div key={i} dangerouslySetInnerHTML={{ __html: block.html || '' }} />
            ))}
        </div>
    );
}

// ── Main Modal ─────────────────────────────────────────────────────────────────

/**
 * TemplatesModal
 * Props:
 *   hasContent   boolean  — true if editor already has content (shows warning)
 *   onLoad       (blocks) => void
 *   onClose      () => void
 */
export default function TemplatesModal({ hasContent, onLoad, onClose }) {
    const [selected, setSelected]     = useState(null);
    const [showWarning, setShowWarning] = useState(false);
    const [previewMode, setPreviewMode] = useState(false);

    const handleUse = () => {
        if (hasContent && !showWarning) {
            setShowWarning(true);
            return;
        }
        if (selected) {
            // Deep-clone blocks so template definitions are not mutated
            onLoad(selected.blocks.map(b => ({ ...b })));
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl">

                {/* Header */}
                <div className="shrink-0 px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-white">Report Templates</h3>
                        <p className="text-xs text-gray-500 mt-0.5">Choose a template to start from — all text is editable and data slots can be filled with your files.</p>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-hidden flex min-h-0">

                    {/* Left — template list */}
                    <div className="w-80 shrink-0 overflow-y-auto border-r border-gray-800 p-4 space-y-3">
                        {/* Blank option */}
                        <button
                            onClick={() => setSelected({ id: 'blank', name: 'Blank Document', category: 'Basic', icon: 'blank', description: 'Start with an empty page.', blocks: [{ type: 'text', html: '' }] })}
                            className={`text-left p-3 rounded-xl border transition w-full ${
                                selected?.id === 'blank'
                                    ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500'
                                    : 'border-gray-700 bg-gray-800 hover:border-gray-500'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${selected?.id === 'blank' ? 'bg-orange-500 text-white' : 'bg-gray-700 text-gray-400'}`}>
                                    <IconBlank />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-white">Blank Document</p>
                                    <p className="text-xs text-gray-500">Start with an empty page</p>
                                </div>
                            </div>
                        </button>

                        <p className="text-[10px] uppercase tracking-widest text-gray-600 px-1 pt-2">Templates</p>
                        {REPORT_TEMPLATES.map(t => (
                            <TemplateCard
                                key={t.id}
                                template={t}
                                selected={selected?.id === t.id}
                                onSelect={setSelected}
                            />
                        ))}
                    </div>

                    {/* Right — preview */}
                    <div className="flex-1 flex flex-col min-w-0 p-4 gap-3">
                        {selected && selected.id !== 'blank' ? (
                            <>
                                <div className="shrink-0 flex items-center justify-between">
                                    <p className="text-sm font-semibold text-white">{selected.name}</p>
                                    <button
                                        onClick={() => setPreviewMode(p => !p)}
                                        className="text-xs text-gray-400 hover:text-white transition px-2 py-1 rounded bg-gray-800 border border-gray-700"
                                    >
                                        {previewMode ? 'Hide preview' : 'Show preview'}
                                    </button>
                                </div>
                                {previewMode ? (
                                    <TemplatePreview template={selected} />
                                ) : (
                                    <div className="flex-1 overflow-y-auto space-y-2">
                                        {selected.blocks.map((block, i) => {
                                            const isHint = block.html?.includes('⊕');
                                            return (
                                                <div key={i} className={`flex items-start gap-2 p-2 rounded-lg ${isHint ? 'bg-gray-800/50 border border-dashed border-gray-700' : 'bg-gray-800 border border-gray-700'}`}>
                                                    <span className={`shrink-0 text-[10px] font-bold mt-0.5 px-1.5 py-0.5 rounded ${isHint ? 'bg-orange-500/20 text-orange-400' : 'bg-gray-700 text-gray-400'}`}>
                                                        {isHint ? 'DATA' : 'TEXT'}
                                                    </span>
                                                    <p className="text-xs text-gray-400 leading-snug">
                                                        {isHint
                                                            ? block.html.replace(/<[^>]+>/g, '').replace('⊕ ', '')
                                                            : block.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) + (block.html.length > 120 ? '…' : '')
                                                        }
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="flex-1 flex items-center justify-center text-gray-600 text-sm italic">
                                {selected?.id === 'blank'
                                    ? <p className="text-gray-500 text-center">A blank page — start writing immediately.</p>
                                    : 'Select a template on the left to see its structure.'
                                }
                            </div>
                        )}
                    </div>
                </div>

                {/* Warning */}
                {showWarning && (
                    <div className="shrink-0 mx-6 mb-0 mt-0 px-4 py-3 bg-yellow-500/10 border border-yellow-500/40 rounded-xl">
                        <p className="text-sm text-yellow-300 font-medium">Replace current content?</p>
                        <p className="text-xs text-yellow-400/80 mt-0.5">Your current report will be replaced with the selected template. This cannot be undone.</p>
                    </div>
                )}

                {/* Footer */}
                <div className="shrink-0 px-6 py-4 border-t border-gray-800 flex items-center justify-between">
                    <button onClick={onClose} className="text-sm text-gray-400 hover:text-white transition px-4 py-2 rounded-lg hover:bg-gray-800">
                        Cancel
                    </button>
                    <button
                        onClick={handleUse}
                        disabled={!selected}
                        className="bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-sm font-semibold px-6 py-2 rounded-xl transition"
                    >
                        {showWarning ? 'Yes, replace & load template' : 'Load Template →'}
                    </button>
                </div>
            </div>
        </div>
    );
}
