import React from 'react';
import { segmentText, resolveTag } from './tagParser';
import DataTableBlock from './DataTableBlock';

// ── Markdown-to-JSX renderer (text segments only) ─────────────────────────────

function renderInline(text) {
    // Split on **bold**, _italic_, `code`
    const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g);
    return parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
        if (p.startsWith('_') && p.endsWith('_')) return <em key={i}>{p.slice(1, -1)}</em>;
        if (p.startsWith('`') && p.endsWith('`')) return <code key={i} className="bg-gray-700 text-orange-300 text-xs px-1.5 py-0.5 rounded font-mono">{p.slice(1, -1)}</code>;
        return p;
    });
}

function renderTextSegment(content, keyBase) {
    const lines = content.split('\n');
    const nodes = [];
    let listItems = [];

    const flushList = () => {
        if (listItems.length) {
            nodes.push(
                <ul key={`list-${keyBase}-${nodes.length}`} className="list-disc list-inside my-1 space-y-0.5 text-gray-300 text-sm">
                    {listItems.map((li, i) => <li key={i}>{renderInline(li)}</li>)}
                </ul>
            );
            listItems = [];
        }
    };

    lines.forEach((line, idx) => {
        const t = line.trim();
        if (!t) {
            flushList();
            nodes.push(<div key={`${keyBase}-br-${idx}`} className="h-2" />);
            return;
        }
        if (/^# /.test(t)) {
            flushList();
            nodes.push(<h1 key={`${keyBase}-h1-${idx}`} className="text-xl font-bold text-white mt-4 mb-2">{renderInline(t.slice(2))}</h1>);
        } else if (/^## /.test(t)) {
            flushList();
            nodes.push(<h2 key={`${keyBase}-h2-${idx}`} className="text-base font-bold text-gray-100 mt-3 mb-1.5">{renderInline(t.slice(3))}</h2>);
        } else if (/^### /.test(t)) {
            flushList();
            nodes.push(<h3 key={`${keyBase}-h3-${idx}`} className="text-sm font-semibold text-gray-200 mt-2 mb-1 uppercase tracking-wide">{renderInline(t.slice(4))}</h3>);
        } else if (/^[-*] /.test(t)) {
            listItems.push(t.slice(2));
        } else {
            flushList();
            nodes.push(<p key={`${keyBase}-p-${idx}`} className="text-gray-300 text-sm leading-relaxed">{renderInline(t)}</p>);
        }
    });
    flushList();
    return nodes;
}

// ── Main preview component ─────────────────────────────────────────────────────

/**
 * ReportPreview
 * Renders the report editor text into a rich document preview.
 *
 * Props:
 *   text         string       — raw editor content
 *   uploadsData  object       — { [alias]: { headers, rows } }
 *   loadingDocs  string[]     — doc aliases currently being fetched
 */
export default function ReportPreview({ text, uploadsData, loadingDocs = [] }) {
    if (!text.trim()) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center py-20 text-gray-600">
                <svg className="w-10 h-10 mb-3 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-sm">Nothing to preview yet.</p>
                <p className="text-xs mt-1 text-gray-700">Switch to Edit and start writing your report.</p>
            </div>
        );
    }

    const segments = segmentText(text);

    const rendered = segments.map((seg, idx) => {
        if (seg.type === 'text') {
            return <React.Fragment key={idx}>{renderTextSegment(seg.content, idx)}</React.Fragment>;
        }

        // Tag segment
        const isLoading = loadingDocs.includes(seg.docname);
        if (isLoading) {
            return (
                <span key={idx} className="inline-flex items-center gap-1 text-xs font-mono bg-orange-500/10 text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded">
                    <span className="w-2.5 h-2.5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    {seg.raw}
                </span>
            );
        }

        const resolved = resolveTag(seg, uploadsData);

        if (resolved.error) {
            return (
                <span key={idx} className="inline-flex items-center gap-1 text-xs font-mono bg-red-900/20 text-red-400 border border-red-700/40 px-2 py-0.5 rounded" title={resolved.error}>
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01"/></svg>
                    {seg.raw}
                </span>
            );
        }

        if (resolved.type === 'inline') {
            return (
                <span key={idx} className="inline font-mono text-sm text-orange-300 bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded" title={`${resolved.count} value(s) from ${seg.docname}.${seg.column}`}>
                    {resolved.values.length === 0
                        ? <span className="text-gray-500 italic">no values</span>
                        : resolved.values.join(', ')}
                </span>
            );
        }

        if (resolved.type === 'table') {
            return (
                <DataTableBlock
                    key={idx}
                    headers={resolved.headers}
                    rows={resolved.rows}
                    count={resolved.count}
                    tag={seg.raw}
                />
            );
        }

        return null;
    });

    return (
        <div className="h-full overflow-y-auto px-6 py-4 space-y-1 leading-relaxed">
            {rendered}
        </div>
    );
}
