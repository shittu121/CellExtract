import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { API_BASE, getToken } from '../../lib/api';
import { UploadIcon, SheetIcon, CheckIcon, Spinner } from '../icons';
import UploadPreview from './UploadPreview';

// upload one sheet
async function uploadSheet(file, category, sheetName, headerRow) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', category || 'Excel');
    if (sheetName) fd.append('sheet_name', sheetName);
    if (headerRow !== '' && headerRow !== null && !isNaN(headerRow)) {
        fd.append('force_header_row', headerRow);
    }
    const res = await fetch(`${API_BASE}/api/uploads`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getToken()}` },
        body: fd,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Upload failed');
    return json.data;
}

// fetch first-page rows
async function fetchPreviewRows(uploadId) {
    const token = getToken();
    const res = await fetch(`${API_BASE}/api/uploads/${uploadId}/rows?page=1&page_size=50`, {
        headers: { 'Authorization': `Bearer ${token}` },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to fetch rows');
    return { headers: json.data.headers || [], rows: json.data.rows || [], total: json.data.total || 0 };
}

const CATEGORY_MAP = {
    'Excel': { accept: '.xlsx,.xls,.xlsm', label: '.xlsx · .xls · .xlsm', active: true },
    'CSV': { accept: '.csv', label: '.csv', active: true },
    'PDF': { accept: '.pdf', label: '.pdf', active: false },
    'Word': { accept: '.docx,.doc', label: '.docx · .doc', active: false },
    'Database': { accept: '.sql,.sqlite,.db', label: '.sql · .sqlite', active: false },
    'Web': { accept: '.html,.htm', label: '.html', active: false },
    'API': { accept: '.json', label: '.json', active: false },
    'Other': { accept: '*/*', label: 'any', active: false },
};

export default function UploadPanel({ onUploadSuccess }) {
    const [file, setFile] = useState(null);
    const [sheets, setSheets] = useState([]);
    const [sheetsLoading, setSheetsLoading] = useState(false);
    const [sheetsError, setSheetsError] = useState('');
    const [mode, setMode] = useState('all'); // 'all' | 'single'
    const [selectedSheet, setSelectedSheet] = useState('');
    const [category, setCategory] = useState('Excel');
    const [uploadLoading, setUploadLoading] = useState(false);
    const [progress, setProgress] = useState(null); // { current, total, sheetName }
    const [uploadError, setUploadError] = useState('');
    const [uploadedSheets, setUploadedSheets] = useState([]); // [{ sheetName, upload, headers, rows, total }]
    const [activePreview, setActivePreview] = useState('');
    const [headerRow, setHeaderRow] = useState(''); // User manual override
    const [showManualHeader, setShowManualHeader] = useState(false); // Only show after failure
    const fileInputRef = useRef(null);

    // ── file selected → discover sheets ──────────────────────────────────────
    const handleFileChange = async (e) => {
        const chosen = e.target.files?.[0] ?? null;
        setFile(chosen);
        setSheets([]);
        setSelectedSheet('');
        setSheetsError('');
        setUploadError('');
        setUploadedSheets([]);
        setActivePreview('');
        setMode('all');
        setShowManualHeader(false);
        setHeaderRow('');

        if (!chosen) return;

        const ext = chosen.name.split('.').pop().toLowerCase();
        if (ext === 'csv') { setMode('single'); return; }
        // For PDF/Word/etc skip sheet discovery
        if (['pdf', 'docx', 'doc', 'json', 'sql', 'sqlite', 'db', 'html'].includes(ext)) {
            setMode('single');
            return;
        }

        setSheetsLoading(true);
        try {
            const fd = new FormData();
            fd.append('file', chosen);
            const res = await fetch(`${API_BASE}/api/uploads/sheets`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${getToken()}` },
                body: fd,
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not read sheets');
            const list = json.data?.sheets || [];
            setSheets(list);
            if (list.length > 0) setSelectedSheet(list[0]);
        } catch (err) {
            setSheetsError(err.message);
            setMode('single');
        } finally {
            setSheetsLoading(false);
        }
    };

    // ── upload ────────────────────────────────────────────────────────────────
    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file) return;

        setUploadLoading(true);
        setUploadError('');
        setUploadedSheets([]);
        setActivePreview('');

        const isCSV = file.name.toLowerCase().endsWith('.csv');
        const isComplex = file.name.toLowerCase().match(/\.(xlsx|xls|xlsm)$/);

        const sheetsToUpload = (!isComplex)
            ? [null]
            : mode === 'all' && sheets.length > 0
                ? sheets
                : [selectedSheet || null];

        const results = [];
        try {
            for (let i = 0; i < sheetsToUpload.length; i++) {
                const sName = sheetsToUpload[i];
                setProgress({ current: i + 1, total: sheetsToUpload.length, sheetName: sName || file.name });
                const uploadData = await uploadSheet(file, category, sName || undefined, headerRow);
                const preview = await fetchPreviewRows(uploadData.id);
                results.push({ sheetName: uploadData.sheet_name, upload: uploadData, ...preview });
            }

            setUploadedSheets(results);
            setActivePreview(results[0]?.sheetName || '');

            setFile(null);
            setSheets([]);
            setSelectedSheet('');
            if (fileInputRef.current) fileInputRef.current.value = '';

            if (onUploadSuccess) onUploadSuccess(results.map((r) => r.upload));
        } catch (err) {
            setUploadError(err.message);
            // If detection failed, show the manual input field
            if (err.message.toLowerCase().includes('detect')) {
                setShowManualHeader(true);
            }
        } finally {
            setUploadLoading(false);
            setProgress(null);
        }
    };

    const isExcel = file && file.name.toLowerCase().match(/\.(xlsx|xls|xlsm)$/);
    const multipleSheets = isExcel && sheets.length > 1;

    return (
        <div className="flex flex-col h-full bg-gradient-to-b from-gray-950 to-gray-900 overflow-auto">
            {/* Page header */}
            <div className="px-6 py-5 border-b border-gray-800">
                <h2 className="text-xl font-bold text-white">Upload Data File</h2>
                <p className="text-gray-400 text-sm mt-0.5">
                    Select a category and upload your source file for cell extraction.
                </p>
            </div>

            {/* Form */}
            <div className="px-6 py-6">
                <div className="bg-gray-800/80 border border-gray-700 rounded-2xl p-6 max-w-2xl">
                    <form onSubmit={handleUpload} className="flex flex-col gap-5">
                        {/* Data Category */}
                        <div>
                            <label className="block text-white text-sm font-semibold mb-3">
                                Data Category
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {Object.entries(CATEGORY_MAP).map(([cat, info]) => (
                                    <div key={cat} className="relative group">
                                        <button
                                            type="button"
                                            disabled={!info.active}
                                            onClick={() => {
                                                if (!info.active) return;
                                                setCategory(cat);
                                                setFile(null); // Clear file when category changes to avoid mismatch
                                                if (fileInputRef.current) fileInputRef.current.value = '';
                                            }}
                                            className={`w-full px-3 py-2 rounded-xl text-xs font-bold transition border relative ${category === cat
                                                    ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/20'
                                                    : !info.active
                                                        ? 'bg-gray-900/50 border-gray-800 text-gray-600 cursor-not-allowed opacity-60'
                                                        : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500'
                                                }`}
                                        >
                                            {cat}
                                        </button>
                                        {!info.active && (
                                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-gray-200 text-[10px] px-2 py-1 rounded border border-gray-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                                                Coming Soon
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* File picker */}
                        <div>
                            <label className="block text-white text-sm font-semibold mb-2">
                                Select {category} File
                                <span className="ml-2 text-gray-500 font-normal">{CATEGORY_MAP[category].label}</span>
                            </label>
                            <input
                                ref={fileInputRef}
                                id="upload-file-input"
                                type="file"
                                accept={CATEGORY_MAP[category].accept}
                                onChange={handleFileChange}
                                className="block w-full text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-orange-500 file:text-white hover:file:bg-orange-600 file:transition file:cursor-pointer cursor-pointer"
                            />
                            {file && (
                                <p className="mt-2 text-xs text-gray-400">
                                    Selected: <span className="text-orange-400 font-medium">{file.name}</span>
                                    {' '}({(file.size / 1024).toFixed(1)} KB)
                                </p>
                            )}
                        </div>

                        {/* Sheet options — Excel only */}
                        {isExcel && (
                            <div>
                                <label className="flex items-center gap-2 text-white text-sm font-semibold mb-3">
                                    <SheetIcon /> Sheet Import Mode
                                </label>

                                {sheetsLoading && (
                                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                                        <Spinner /> Reading workbook sheets…
                                    </div>
                                )}

                                {sheetsError && <p className="text-red-400 text-sm">{sheetsError}</p>}

                                {!sheetsLoading && sheets.length > 1 && (
                                    <div className="flex flex-col gap-3">
                                        {/* Mode toggle */}
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setMode('all')}
                                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition ${mode === 'all' ? 'bg-orange-500 border-orange-500 text-white' : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'}`}
                                            >
                                                {mode === 'all' && <CheckIcon />}
                                                All Sheets ({sheets.length})
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMode('single')}
                                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition ${mode === 'single' ? 'bg-orange-500 border-orange-500 text-white' : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'}`}
                                            >
                                                {mode === 'single' && <CheckIcon />}
                                                Single Sheet
                                            </button>
                                        </div>

                                        {/* All sheets list */}
                                        {mode === 'all' && (
                                            <div className="bg-gray-900/60 border border-gray-700 rounded-xl px-4 py-3">
                                                <p className="text-xs text-gray-400 mb-2 font-medium">
                                                    All {sheets.length} sheets will be imported:
                                                </p>
                                                <div className="flex flex-wrap gap-2">
                                                    {sheets.map((s) => (
                                                        <span key={s} className="flex items-center gap-1 bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs px-2.5 py-1 rounded-lg font-medium">
                                                            <SheetIcon />{s}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Single sheet picker */}
                                        {mode === 'single' && (
                                            <div className="flex flex-wrap gap-2">
                                                {sheets.map((s) => (
                                                    <button
                                                        key={s}
                                                        type="button"
                                                        onClick={() => setSelectedSheet(s)}
                                                        className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition border ${selectedSheet === s ? 'bg-orange-500 border-orange-500 text-white' : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'}`}
                                                    >
                                                        {s}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {!sheetsLoading && sheets.length === 1 && (
                                    <p className="text-gray-400 text-sm">
                                        Sheet: <span className="text-gray-200 font-medium">{sheets[0]}</span>
                                        <span className="ml-2 text-gray-600">(only one sheet — will be imported)</span>
                                    </p>
                                )}

                                {!sheetsLoading && sheets.length === 0 && !sheetsError && (
                                    <input
                                        type="text"
                                        value={selectedSheet}
                                        onChange={(e) => setSelectedSheet(e.target.value)}
                                        placeholder="Sheet name (optional)"
                                        className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 transition placeholder-gray-600"
                                    />
                                )}
                            </div>
                        )}

                        {/* Header Row Index (Manual Override) - Hidden until needed */}
                        {showManualHeader && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-orange-500/5 border border-orange-500/20 rounded-xl p-4"
                            >
                                <label className="block text-white text-sm font-semibold mb-1">
                                    Header Starts at Row
                                </label>
                                <p className="text-gray-400 text-xs mb-3 font-medium">
                                    Manual selection required: please enter the 0-based index of your header row (e.g. 0 for the 1st row).
                                </p>
                                <input
                                    type="number"
                                    min="0"
                                    value={headerRow}
                                    onChange={(e) => setHeaderRow(e.target.value)}
                                    placeholder="Enter row index..."
                                    className="w-full max-w-[200px] bg-gray-900 border border-orange-500/30 text-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 transition placeholder-gray-600"
                                />
                            </motion.div>
                        )}

                        {/* Progress bar */}
                        {uploadLoading && progress && (
                            <div className="bg-gray-900 border border-gray-700 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm text-gray-300 font-medium">
                                        Uploading sheet <span className="text-orange-400 font-bold">{progress.current}</span> of {progress.total}
                                    </span>
                                    <span className="text-xs text-gray-500 font-mono truncate max-w-xs">{progress.sheetName}</span>
                                </div>
                                <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                                    <motion.div
                                        className="bg-gradient-to-r from-orange-500 to-orange-400 h-2 rounded-full"
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(progress.current / progress.total) * 100}%` }}
                                        transition={{ duration: 0.35 }}
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-1.5">
                                    {Math.round((progress.current / progress.total) * 100)}% complete
                                </p>
                            </div>
                        )}

                        {/* Error */}
                        {uploadError && (
                            <div className="bg-red-900/30 border border-red-700 rounded-lg px-4 py-3 text-red-300 text-sm">
                                {uploadError}
                            </div>
                        )}

                        {/* Submit */}
                        <div className="flex items-center gap-3">
                            <button
                                type="submit"
                                disabled={uploadLoading || !file || sheetsLoading}
                                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2.5 px-6 rounded-lg transition"
                            >
                                <UploadIcon />
                                {uploadLoading
                                    ? 'Uploading…'
                                    : multipleSheets && mode === 'all'
                                        ? `Upload All ${sheets.length} Sheets`
                                        : 'Upload File'}
                            </button>
                            {uploadLoading && <Spinner />}
                        </div>
                    </form>
                </div>
            </div>

            {/* Preview Section */}
            <UploadPreview
                uploadedSheets={uploadedSheets}
                activePreview={activePreview}
                setActivePreview={setActivePreview}
            />
        </div>
    );
}
