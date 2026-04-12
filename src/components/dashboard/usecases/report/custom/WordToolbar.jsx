import React, { useState } from 'react';

function Btn({ title, onMouseDown, active, children, wide }) {
    return (
        <button
            title={title}
            onMouseDown={onMouseDown}
            className={`flex items-center justify-center gap-1 px-2 py-1 rounded text-xs font-medium transition select-none border ${
                active
                    ? 'bg-blue-100 border-blue-400 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
            } ${wide ? 'px-3' : 'min-w-[28px]'}`}
        >
            {children}
        </button>
    );
}

function Sep() {
    return <div className="w-px h-5 bg-gray-300 mx-0.5 self-center" />;
}

/**
 * WordToolbar
 * A Microsoft Word–style formatting toolbar.
 * All buttons use onMouseDown + e.preventDefault() so the contenteditable
 * never loses focus and the text selection is preserved when clicking buttons.
 *
 * Props:
 *   onInsertData    () => void
 *   onInsertTable   () => void
 *   onInsertSummary () => void
 *   onTemplates     () => void
 *   onSave          () => void
 *   saved           boolean
 *   onExport        () => void
 *   exported        boolean
 */
export default function WordToolbar({ onInsertData, onInsertTable, onInsertSummary, onTemplates, onBranding, onSave, saved, onExport, exported }) {
    const [fontSizeOpen, setFontSizeOpen] = useState(false);

    const cmd = (command, value = null) => (e) => {
        e.preventDefault();
        document.execCommand(command, false, value);
    };

    const formatBlock = (tag) => (e) => {
        e.preventDefault();
        document.execCommand('formatBlock', false, tag);
    };

    const FONT_SIZES = [
        { label: '8',  value: '1' },
        { label: '10', value: '2' },
        { label: '12', value: '3' },
        { label: '14', value: '4' },
        { label: '18', value: '5' },
        { label: '24', value: '6' },
        { label: '36', value: '7' },
    ];

    return (
        <div className="shrink-0 flex items-center flex-wrap gap-1 px-3 py-2 bg-gray-50 border-b-2 border-gray-300 select-none">

            {/* Templates */}
            <button
                onMouseDown={e => { e.preventDefault(); onTemplates(); }}
                title="Browse report templates"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-gray-800 hover:bg-gray-700 text-white border border-gray-600 transition"
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"/></svg>
                Templates
            </button>

            {/* Branding */}
            {onBranding && (
                <button
                    onMouseDown={e => { e.preventDefault(); onBranding(); }}
                    title="Report branding settings (logo, colour, font)"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-purple-700 hover:bg-purple-600 text-white border border-purple-600 transition"
                >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                    </svg>
                    Branding
                </button>
            )}

            <Sep />

            {/* Undo / Redo */}
            <Btn title="Undo (Ctrl+Z)" onMouseDown={cmd('undo')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v0a5 5 0 01-5 5H9m-6-10l4-4-4-4"/></svg>
            </Btn>
            <Btn title="Redo (Ctrl+Y)" onMouseDown={cmd('redo')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 10H11a5 5 0 00-5 5v0a5 5 0 005 5h4M15 10l4-4-4-4"/></svg>
            </Btn>

            <Sep />

            {/* Heading / paragraph style */}
            <Btn title="Normal text" onMouseDown={formatBlock('p')} wide>Normal</Btn>
            <Btn title="Heading 1" onMouseDown={formatBlock('h1')} wide><span className="font-bold text-sm">H1</span></Btn>
            <Btn title="Heading 2" onMouseDown={formatBlock('h2')} wide><span className="font-bold text-xs">H2</span></Btn>
            <Btn title="Heading 3" onMouseDown={formatBlock('h3')} wide><span className="font-bold text-[10px]">H3</span></Btn>

            <Sep />

            {/* Font size */}
            <div className="relative">
                <button
                    title="Font size"
                    onMouseDown={e => { e.preventDefault(); setFontSizeOpen(o => !o); }}
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 min-w-[48px] justify-between"
                >
                    <span>Size</span>
                    <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/></svg>
                </button>
                {fontSizeOpen && (
                    <div className="absolute top-full left-0 mt-1 bg-white border border-gray-300 rounded shadow-lg z-50 py-1 min-w-[60px]">
                        {FONT_SIZES.map(s => (
                            <button
                                key={s.value}
                                onMouseDown={e => { e.preventDefault(); document.execCommand('fontSize', false, s.value); setFontSizeOpen(false); }}
                                className="w-full text-left px-3 py-1 text-xs text-gray-700 hover:bg-blue-50"
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <Sep />

            {/* Character formatting */}
            <Btn title="Bold (Ctrl+B)" onMouseDown={cmd('bold')}><strong>B</strong></Btn>
            <Btn title="Italic (Ctrl+I)" onMouseDown={cmd('italic')}><em>I</em></Btn>
            <Btn title="Underline (Ctrl+U)" onMouseDown={cmd('underline')}><span className="underline">U</span></Btn>
            <Btn title="Strikethrough" onMouseDown={cmd('strikeThrough')}><span className="line-through">S</span></Btn>

            <Sep />

            {/* Alignment */}
            <Btn title="Align left" onMouseDown={cmd('justifyLeft')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="5" width="18" height="2" rx="1"/><rect x="3" y="10" width="12" height="2" rx="1"/><rect x="3" y="15" width="18" height="2" rx="1"/><rect x="3" y="20" width="12" height="2" rx="1"/></svg>
            </Btn>
            <Btn title="Center" onMouseDown={cmd('justifyCenter')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="5" width="18" height="2" rx="1"/><rect x="6" y="10" width="12" height="2" rx="1"/><rect x="3" y="15" width="18" height="2" rx="1"/><rect x="6" y="20" width="12" height="2" rx="1"/></svg>
            </Btn>
            <Btn title="Align right" onMouseDown={cmd('justifyRight')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="5" width="18" height="2" rx="1"/><rect x="9" y="10" width="12" height="2" rx="1"/><rect x="3" y="15" width="18" height="2" rx="1"/><rect x="9" y="20" width="12" height="2" rx="1"/></svg>
            </Btn>
            <Btn title="Justify" onMouseDown={cmd('justifyFull')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="5" width="18" height="2" rx="1"/><rect x="3" y="10" width="18" height="2" rx="1"/><rect x="3" y="15" width="18" height="2" rx="1"/><rect x="3" y="20" width="18" height="2" rx="1"/></svg>
            </Btn>

            <Sep />

            {/* Lists */}
            <Btn title="Bulleted list" onMouseDown={cmd('insertUnorderedList')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
            </Btn>
            <Btn title="Numbered list" onMouseDown={cmd('insertOrderedList')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 6h11M10 12h11M10 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>
            </Btn>

            <Sep />

            {/* Indent */}
            <Btn title="Increase indent" onMouseDown={cmd('indent')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M9 12h12M3 12l4 3-4 3M3 18h18"/></svg>
            </Btn>
            <Btn title="Decrease indent" onMouseDown={cmd('outdent')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M9 12h12M7 12l-4 3 4 3M3 18h18"/></svg>
            </Btn>

            <Sep />

            {/* Insert horizontal line */}
            <Btn title="Insert horizontal line" onMouseDown={e => { e.preventDefault(); document.execCommand('insertHTML', false, '<hr style="border:none;border-top:1px solid #000;margin:8px 0">'); }} wide>
                — Line
            </Btn>

            {/* Insert blank table */}
            <button
                onMouseDown={e => { e.preventDefault(); onInsertTable(); }}
                title="Insert a blank editable table"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M10 3v18M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z"/></svg>
                Table
            </button>

            <div className="flex-1" />

            {/* Save */}
            <button
                onMouseDown={e => { e.preventDefault(); onSave(); }}
                title="Save draft (Ctrl+S)"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition ${
                    saved
                        ? 'bg-green-600 text-white'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                }`}
            >
                {saved ? (
                    <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                        Saved
                    </>
                ) : (
                    <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>
                        Save
                    </>
                )}
            </button>

            {/* Insert Summary */}
            <button
                onMouseDown={e => { e.preventDefault(); onInsertSummary(); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-gray-700 hover:bg-gray-600 text-white border border-gray-600 transition"
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                Summary Table
            </button>

            {/* Insert Data */}
            <button
                onMouseDown={e => { e.preventDefault(); onInsertData(); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-white transition"
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M10 3v18M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z"/></svg>
                Insert Data
            </button>

            {/* Export */}
            <button
                onMouseDown={e => { e.preventDefault(); onExport(); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition ${
                    exported
                        ? 'bg-green-600 text-white'
                        : 'bg-blue-700 hover:bg-blue-600 text-white'
                }`}
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                {exported ? '✓ Saved!' : 'Export to Word'}
            </button>
        </div>
    );
}
