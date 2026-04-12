import React, { useState, useRef, useEffect, useCallback } from 'react';
import WordToolbar from './WordToolbar';
import DataBlock from './DataBlock';
import SummaryBlock from './SummaryBlock';
import InsertDataModal from './InsertDataModal';
import SummaryTableBuilder from './SummaryTableBuilder';
import TemplatesModal from './TemplatesModal';
import BrandingPanel from './BrandingPanel';
import ExportValidationModal from './ExportValidationModal';
import { exportBlocksToWord } from './wordExport';
import { validateBeforeExport } from './exportValidation';
import { loadBranding } from '../../../../../lib/brandingStorage';

let _id = 1;
const uid = () => String(_id++);

// ── Single content-editable text block ────────────────────────────────────────

const TextSection = React.forwardRef(function TextSection({ block, onHtmlChange }, forwardedRef) {
    const domRef = useRef(null);

    const setRef = useCallback((el) => {
        domRef.current = el;
        if (typeof forwardedRef === 'function') forwardedRef(el);
        else if (forwardedRef) forwardedRef.current = el;
    }, [forwardedRef]);

    useEffect(() => {
        if (domRef.current && block.html) {
            domRef.current.innerHTML = block.html;
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div
            ref={setRef}
            id={`block-${block.id}`}
            contentEditable
            suppressContentEditableWarning
            onInput={() => onHtmlChange(block.id, domRef.current?.innerHTML || '')}
            data-placeholder="Start typing here…"
            style={{ outline: 'none', minHeight: '1.5em', caretColor: '#000' }}
            className="word-block focus:bg-transparent"
        />
    );
});

// ── CSS for the Word page ─────────────────────────────────────────────────────

const PAGE_STYLES = `
.word-page h1 { font-size: 24pt; font-weight: bold; margin: 12pt 0 6pt; }
.word-page h2 { font-size: 16pt; font-weight: bold; margin: 10pt 0 4pt; }
.word-page h3 { font-size: 13pt; font-weight: bold; margin: 8pt 0 3pt; }
.word-page p, .word-page div { margin: 0; padding: 0; }
.word-page ul { list-style: disc; padding-left: 24pt; margin: 4pt 0; }
.word-page ol { list-style: decimal; padding-left: 24pt; margin: 4pt 0; }
.word-page li { margin: 1pt 0; }
.word-page hr { border: none; border-top: 1px solid #000; margin: 8pt 0; }
[data-placeholder]:empty:before {
  content: attr(data-placeholder);
  color: #aaa;
  pointer-events: none;
  font-style: italic;
}
`;

// ── Collect live HTML from DOM before export / save ───────────────────────────

function collectBlocksForExport(blocks, blockRefs) {
    return blocks.map(b => {
        if (b.type === 'text') {
            const el = blockRefs.current[b.id];
            return { ...b, html: el ? el.innerHTML : b.html };
        }
        return b;
    });
}

const collectBlocksForSave = collectBlocksForExport;

// ── Main ReportEditor ─────────────────────────────────────────────────────────

/**
 * ReportEditor
 * A Microsoft Word–like rich text editor with embedded data blocks.
 *
 * Props:
 *   reportName    string
 *   uploads       upload[]
 *   uploadsData   { [alias]: { headers, rows } }
 *   loadingDocs   string[]
 *   onRequestLoad (upload) => void
 *   initialBlocks Array|null
 *   onSave        (blocks) => void
 */
export default function ReportEditor({
    reportName,
    uploads,
    uploadsData,
    loadingDocs,
    onRequestLoad,
    initialBlocks,
    onSave,
}) {
    const [blocks, setBlocks] = useState(() =>
        initialBlocks?.length ? initialBlocks : [{ id: uid(), type: 'text', html: '' }]
    );
    const [insertModal, setInsertModal]     = useState(null);
    const [summaryModal, setSummaryModal]   = useState(null);
    const [templatesModal, setTemplatesModal] = useState(false);
    const [brandingOpen, setBrandingOpen]   = useState(false);
    const [validationState, setValidationState] = useState(null); // { warnings, errors, exportBlocks } | null
    const [editBlockId, setEditBlockId]     = useState(null);
    const [exported, setExported]           = useState(false);
    const [saved, setSaved]                 = useState(false);

    const blockRefs    = useRef({});
    const autoSaveTimer = useRef(null);
    const registerRef  = (id, el) => { if (el) blockRefs.current[id] = el; };

    // ── Block CRUD ────────────────────────────────────────────────────────────

    const updateHtml = useCallback((id, html) => {
        setBlocks(prev => prev.map(b => b.id === id ? { ...b, html } : b));
    }, []);

    const insertDataBlock = (config) => {
        const newDataBlock = { id: uid(), type: 'data', ...config };
        const afterId = insertModal?.afterBlockId;
        setBlocks(prev => {
            const idx = afterId ? prev.findIndex(b => b.id === afterId) : prev.length - 1;
            const insertAt = idx + 1;
            const next = [...prev];
            if (editBlockId) {
                const editIdx = next.findIndex(b => b.id === editBlockId);
                if (editIdx !== -1) { next[editIdx] = { ...newDataBlock, id: editBlockId }; }
            } else {
                next.splice(insertAt, 0, newDataBlock);
                if (!next[insertAt + 1] || next[insertAt + 1].type === 'data') {
                    next.splice(insertAt + 1, 0, { id: uid(), type: 'text', html: '' });
                }
            }
            return next;
        });
        setInsertModal(null);
        setEditBlockId(null);
    };

    const deleteBlock = (id) => {
        setBlocks(prev => {
            const next = prev.filter(b => b.id !== id);
            return next.length === 0 ? [{ id: uid(), type: 'text', html: '' }] : next;
        });
    };

    const loadTemplate = (templateBlocks) => {
        const fresh = templateBlocks.map(b => ({ ...b, id: uid() }));
        setBlocks(fresh);
        blockRefs.current = {};
        setTemplatesModal(false);
    };

    const openInsertAfter = (blockId) => {
        setEditBlockId(null);
        setInsertModal({ afterBlockId: blockId });
    };

    const openEditDataBlock = (blockId) => {
        setEditBlockId(blockId);
        setInsertModal({ afterBlockId: blockId });
    };

    const insertBlankTable = (rows = 3, cols = 3) => {
        const cell = `<td style="border:1px solid #000;padding:5px 8px;min-width:60px" contenteditable="true">&nbsp;</td>`;
        const row  = `<tr>${cell.repeat(cols)}</tr>`;
        const html = `<table style="border-collapse:collapse;width:100%;margin:8pt 0"><tbody>${row.repeat(rows)}</tbody></table><p></p>`;
        document.execCommand('insertHTML', false, html);
    };

    const insertSummaryBlock = (config) => {
        const newBlock = { id: uid(), type: 'summary', ...config };
        const afterId  = summaryModal?.afterBlockId;
        setBlocks(prev => {
            const idx  = afterId ? prev.findIndex(b => b.id === afterId) : prev.length - 1;
            const next = [...prev];
            next.splice(idx + 1, 0, newBlock);
            if (!next[idx + 2] || next[idx + 2].type !== 'text') {
                next.splice(idx + 2, 0, { id: uid(), type: 'text', html: '' });
            }
            return next;
        });
        setSummaryModal(null);
    };

    const openEditSummaryBlock = (blockId) => {
        setEditBlockId(blockId);
        setSummaryModal({ afterBlockId: blockId });
    };

    // ── Save ──────────────────────────────────────────────────────────────────

    const handleSave = useCallback(() => {
        if (!onSave) return;
        const saveBlocks = collectBlocksForSave(blocks, blockRefs);
        onSave(saveBlocks);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
    }, [blocks, onSave]);

    useEffect(() => {
        if (!onSave) return;
        clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(() => {
            const saveBlocks = collectBlocksForSave(blocks, blockRefs);
            onSave(saveBlocks);
        }, 2000);
        return () => clearTimeout(autoSaveTimer.current);
    }, [blocks, onSave]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Export (with pre-export validation) ───────────────────────────────────

    const handleExport = () => {
        const exportBlocks = collectBlocksForExport(blocks, blockRefs);
        const { warnings, errors } = validateBeforeExport(exportBlocks);

        if (warnings.length > 0 || errors.length > 0) {
            // Show validation modal — user decides whether to proceed
            setValidationState({ warnings, errors, exportBlocks });
        } else {
            // No issues — export immediately
            doExport(exportBlocks);
        }
    };

    const doExport = (exportBlocks) => {
        const branding = loadBranding();
        exportBlocksToWord(reportName, exportBlocks, branding);
        setValidationState(null);
        setExported(true);
        setTimeout(() => setExported(false), 3000);
    };

    // ── Keyboard shortcuts ────────────────────────────────────────────────────

    useEffect(() => {
        const handler = (e) => {
            if (!(e.ctrlKey || e.metaKey)) return;
            if (e.key === 's') {
                e.preventDefault();
                handleSave();
            }
            if (e.key === 'd') {
                e.preventDefault();
                const active   = document.activeElement;
                const blockDiv = active?.closest('[id^="block-"]');
                const blockId  = blockDiv?.id.replace('block-', '');
                setInsertModal({ afterBlockId: blockId || blocks[blocks.length - 1].id });
            }
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [blocks, handleSave]);

    return (
        <>
            <style>{PAGE_STYLES}</style>

            <div className="flex flex-col h-full overflow-hidden bg-gray-300">

                {/* Word toolbar */}
                <WordToolbar
                    onTemplates={() => setTemplatesModal(true)}
                    onBranding={() => setBrandingOpen(true)}
                    onInsertData={() => {
                        const last = blocks[blocks.length - 1];
                        openInsertAfter(last.id);
                    }}
                    onInsertTable={() => insertBlankTable(3, 3)}
                    onInsertSummary={() => {
                        const last = blocks[blocks.length - 1];
                        setSummaryModal({ afterBlockId: last.id });
                    }}
                    onSave={handleSave}
                    saved={saved}
                    onExport={handleExport}
                    exported={exported}
                />

                {/* Ruler hint */}
                <div className="shrink-0 bg-gray-200 border-b border-gray-400 px-4 py-0.5 flex items-center justify-between text-[10px] text-gray-500">
                    <span>Page 1 · {reportName}</span>
                    <span>Ctrl+S — Save &nbsp;|&nbsp; Ctrl+D — Insert Data &nbsp;|&nbsp; Ctrl+Z — Undo &nbsp;|&nbsp; Ctrl+B — Bold &nbsp;|&nbsp; Ctrl+I — Italic &nbsp;|&nbsp; Ctrl+U — Underline</span>
                </div>

                {/* Page area */}
                <div className="flex-1 overflow-y-auto py-8 px-4">
                    <div
                        className="word-page mx-auto bg-white"
                        style={{
                            width: '794px',
                            minHeight: '1123px',
                            padding: '96px',
                            boxShadow: '0 2px 16px rgba(0,0,0,0.25)',
                            fontFamily: '"Calibri", "Segoe UI", "Arial", sans-serif',
                            fontSize: '11pt',
                            lineHeight: '1.6',
                            color: '#000',
                        }}
                    >
                        {blocks.map((block) => (
                            <div key={block.id} className="relative group/block">
                                {block.type === 'text' ? (
                                    <TextSection
                                        block={block}
                                        onHtmlChange={updateHtml}
                                        ref={(el) => { if (el) blockRefs.current[block.id] = el; }}
                                    />
                                ) : block.type === 'summary' ? (
                                    <SummaryBlock
                                        block={block}
                                        onEdit={() => openEditSummaryBlock(block.id)}
                                        onDelete={() => deleteBlock(block.id)}
                                    />
                                ) : (
                                    <DataBlock
                                        block={block}
                                        onEdit={() => openEditDataBlock(block.id)}
                                        onDelete={() => deleteBlock(block.id)}
                                    />
                                )}

                                {block.type === 'text' && (
                                    <div className="absolute -bottom-3 left-0 right-0 flex justify-center gap-1.5 opacity-0 group-hover/block:opacity-100 transition-opacity z-10">
                                        <button onClick={() => openInsertAfter(block.id)} className="flex items-center gap-1 text-[10px] bg-orange-500 text-white px-2.5 py-0.5 rounded-full shadow hover:bg-orange-600 transition">
                                            + Data
                                        </button>
                                        <button onClick={() => { setSummaryModal({ afterBlockId: block.id }); }} className="flex items-center gap-1 text-[10px] bg-gray-700 text-white px-2.5 py-0.5 rounded-full shadow hover:bg-gray-600 transition">
                                            + Summary
                                        </button>
                                        <button onClick={() => insertBlankTable(3, 3)} className="flex items-center gap-1 text-[10px] bg-gray-600 text-white px-2.5 py-0.5 rounded-full shadow hover:bg-gray-500 transition">
                                            + Table
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}

                        {blocks.length === 1 && !blocks[0].html && (
                            <div className="mt-8 text-center text-gray-300 text-sm pointer-events-none select-none">
                                <p>Your report is empty.</p>
                                <p className="text-xs mt-1">Start typing above, click <strong>Templates</strong> to load a pre-built structure, or use <strong>Insert Data</strong> to embed your files.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Templates modal */}
            {templatesModal && (
                <TemplatesModal
                    hasContent={blocks.length > 1 || !!blocks[0]?.html}
                    onLoad={loadTemplate}
                    onClose={() => setTemplatesModal(false)}
                />
            )}

            {/* Insert Data modal */}
            {insertModal !== null && (
                <InsertDataModal
                    uploads={uploads}
                    uploadsData={uploadsData}
                    onRequestLoad={onRequestLoad}
                    onInsert={insertDataBlock}
                    onClose={() => { setInsertModal(null); setEditBlockId(null); }}
                />
            )}

            {/* Summary Table builder */}
            {summaryModal !== null && (
                <SummaryTableBuilder
                    uploads={uploads}
                    uploadsData={uploadsData}
                    onRequestLoad={onRequestLoad}
                    onInsert={insertSummaryBlock}
                    onClose={() => { setSummaryModal(null); setEditBlockId(null); }}
                />
            )}

            {/* Branding panel */}
            <BrandingPanel
                isOpen={brandingOpen}
                onClose={() => setBrandingOpen(false)}
            />

            {/* Pre-export validation modal */}
            {validationState && (
                <ExportValidationModal
                    warnings={validationState.warnings}
                    errors={validationState.errors}
                    onProceed={() => doExport(validationState.exportBlocks)}
                    onCancel={() => setValidationState(null)}
                />
            )}
        </>
    );
}
