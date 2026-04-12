import React from 'react';

function ToolBtn({ title, onClick, active, children, accent }) {
    return (
        <button
            title={title}
            onClick={onClick}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                active
                    ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                    : accent
                        ? `bg-${accent}-500/10 text-${accent}-400 hover:bg-${accent}-500/20 border border-transparent`
                        : 'text-gray-400 hover:text-white hover:bg-gray-700 border border-transparent'
            }`}
        >
            {children}
        </button>
    );
}

function Divider() {
    return <div className="w-px h-5 bg-gray-700 mx-0.5 self-center" />;
}

/**
 * EditorToolbar
 *
 * Props:
 *   textareaRef  React ref to the textarea element
 *   onTextChange (newText) => void
 *   onTriggerAt  () => void  — programmatically insert @
 *   isPreview    boolean
 *   onTogglePreview () => void
 *   onExport     () => void
 *   exporting    boolean
 */
export default function EditorToolbar({
    textareaRef,
    onTextChange,
    onTriggerAt,
    isPreview,
    onTogglePreview,
    onExport,
    exporting,
}) {
    // Insert text at cursor, or wrap selection
    const insertAt = (before, after = '') => {
        const ta = textareaRef.current;
        if (!ta) return;
        const { selectionStart: s, selectionEnd: e, value } = ta;
        const selected = value.slice(s, e);
        const replacement = before + (selected || (after ? 'text' : '')) + after;
        const newVal = value.slice(0, s) + replacement + value.slice(e);
        onTextChange(newVal);
        setTimeout(() => {
            const cursor = s + before.length + (selected || (after ? 'text' : '')).length + after.length;
            ta.selectionStart = cursor;
            ta.selectionEnd = cursor;
            ta.focus();
        }, 0);
    };

    // Insert at start of current line
    const insertLinePrefix = (prefix) => {
        const ta = textareaRef.current;
        if (!ta) return;
        const { selectionStart, value } = ta;
        const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
        const lineEnd = value.indexOf('\n', selectionStart);
        const line = value.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);

        // Toggle: remove if already present
        if (line.startsWith(prefix)) {
            const newVal = value.slice(0, lineStart) + line.slice(prefix.length) + value.slice(lineEnd === -1 ? value.length : lineEnd);
            onTextChange(newVal);
        } else {
            const newVal = value.slice(0, lineStart) + prefix + value.slice(lineStart);
            onTextChange(newVal);
        }
        setTimeout(() => ta.focus(), 0);
    };

    return (
        <div className="flex items-center gap-0.5 px-3 py-2 border-b border-gray-700 bg-gray-850 flex-wrap">
            {/* Headings */}
            <ToolBtn title="Heading 1" onClick={() => insertLinePrefix('# ')}>H1</ToolBtn>
            <ToolBtn title="Heading 2" onClick={() => insertLinePrefix('## ')}>H2</ToolBtn>
            <ToolBtn title="Heading 3" onClick={() => insertLinePrefix('### ')}>H3</ToolBtn>

            <Divider />

            {/* Inline formatting */}
            <ToolBtn title="Bold (wrap selection)" onClick={() => insertAt('**', '**')}>
                <span className="font-bold">B</span>
            </ToolBtn>
            <ToolBtn title="Italic (wrap selection)" onClick={() => insertAt('_', '_')}>
                <span className="italic">I</span>
            </ToolBtn>
            <ToolBtn title="Bullet point" onClick={() => insertLinePrefix('- ')}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
                </svg>
            </ToolBtn>

            <Divider />

            {/* Data tags */}
            <ToolBtn title="Insert data reference (@)" onClick={onTriggerAt} accent="orange">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <circle cx="12" cy="12" r="4" /><path strokeLinecap="round" strokeLinejoin="round" d="M16 8v5a3 3 0 006 0v-1a10 10 0 10-3.92 7.94" />
                </svg>
                Insert Data
            </ToolBtn>
            <ToolBtn title="Insert table template" onClick={() => insertAt('\n@filename.table[col1, col2]\n')} accent="indigo">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M10 3v18M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" />
                </svg>
                Table
            </ToolBtn>

            <Divider />

            {/* View toggle */}
            <ToolBtn title="Toggle preview" onClick={onTogglePreview} active={isPreview}>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                {isPreview ? 'Edit' : 'Preview'}
            </ToolBtn>

            <div className="flex-1" />

            {/* Export */}
            <button
                onClick={onExport}
                disabled={exporting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition disabled:opacity-60"
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                {exporting ? 'Exporting…' : 'Export to Word'}
            </button>
        </div>
    );
}
