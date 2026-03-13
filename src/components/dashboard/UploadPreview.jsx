import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function UploadPreview({ uploadedSheets, activePreview, setActivePreview }) {
    if (!uploadedSheets || uploadedSheets.length === 0) return null;

    const currentPreview = uploadedSheets.find((r) => r.sheetName === activePreview) || uploadedSheets[0];

    return (
        <AnimatePresence>
            {currentPreview && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="px-6 pb-8 mt-6"
                >
                    <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
                        {/* Header */}
                        <div className="px-6 py-4 border-b border-gray-700 flex items-start justify-between gap-4 flex-wrap">
                            <div>
                                <h3 className="text-green-400 font-bold text-base">
                                    ✅ Upload complete — {uploadedSheets.length} sheet{uploadedSheets.length !== 1 ? 's' : ''} imported
                                </h3>
                                <p className="text-gray-400 text-sm mt-0.5">
                                    <span className="text-orange-300 font-medium">{currentPreview.sheetName}</span>
                                    {' '}· {currentPreview.total} row(s) · {currentPreview.headers.length} col(s)
                                </p>
                            </div>
                            <span className="text-xs text-gray-500 bg-gray-700 px-3 py-1 rounded-lg self-start">
                                Preview: first {currentPreview.rows.length} rows
                            </span>
                        </div>

                        {/* Sheet tabs */}
                        {uploadedSheets.length > 1 && (
                            <div className="px-6 py-2.5 border-b border-gray-700 flex items-center gap-2 flex-wrap bg-gray-900/40">
                                <span className="text-gray-500 text-xs font-medium">Sheet:</span>
                                {uploadedSheets.map((r) => (
                                    <button
                                        key={r.sheetName}
                                        onClick={() => setActivePreview(r.sheetName)}
                                        className={`px-3 py-1 text-xs rounded-lg font-semibold transition ${activePreview === r.sheetName ? 'bg-orange-500 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                                    >
                                        {r.sheetName}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Table */}
                        <div className="overflow-auto max-h-72">
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="sticky top-0 bg-gray-900 border-b border-gray-700 z-10">
                                    <tr>
                                        <th className="px-4 py-3 text-gray-500 text-xs font-semibold border-r border-gray-800 w-10">#</th>
                                        {currentPreview.headers.map((col) => (
                                            <th key={col} className="px-4 py-3 text-xs text-orange-300 font-semibold whitespace-nowrap border-r border-gray-800 last:border-r-0 uppercase tracking-wide">
                                                {col}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentPreview.rows.length === 0 ? (
                                        <tr>
                                            <td colSpan={currentPreview.headers.length + 1} className="px-4 py-10 text-center text-gray-500 text-sm">
                                                No data found in this sheet.
                                            </td>
                                        </tr>
                                    ) : (
                                        currentPreview.rows.map((row, idx) => (
                                            <tr key={idx} className="border-b border-gray-800/60 hover:bg-gray-700/30 transition-colors">
                                                <td className="px-4 py-2.5 text-gray-600 text-xs border-r border-gray-800 font-mono">{idx + 1}</td>
                                                {currentPreview.headers.map((col) => (
                                                    <td key={col} className="px-4 py-2.5 text-gray-300 border-r border-gray-800 last:border-r-0 max-w-xs" title={row[col] != null ? String(row[col]) : ''}>
                                                        {row[col] != null
                                                            ? <span className="block truncate">{String(row[col])}</span>
                                                            : <span className="text-gray-600 italic text-xs">—</span>}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
