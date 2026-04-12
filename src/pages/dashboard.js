import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/router';
import UploadsView from '@/components/dashboard/UploadsView';
import UploadPanel from '@/components/dashboard/UploadPanel';
import UseCasesView from '@/components/dashboard/usecases/UseCasesView';
import StatusBar from '@/components/dashboard/StatusBar';
import ToastContainer from '@/components/ui/ToastContainer';
import { ToastProvider, useToast } from '@/lib/toast';
import { FolderIcon, UploadIcon, ZapIcon } from '@/components/icons';

// ── Nav items ─────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
    { id: 'uploads',  label: 'My Uploads',  icon: <FolderIcon /> },
    { id: 'upload',   label: 'Upload File',  icon: <UploadIcon /> },
    { id: 'usecases', label: 'Use Cases',    icon: <ZapIcon /> },
];

// ── User avatar initials ──────────────────────────────────────────────────────
function getInitial(email = '') {
    return (email[0] || 'U').toUpperCase();
}

// ── Global drag overlay ───────────────────────────────────────────────────────
function DragOverlay({ visible }) {
    if (!visible) return null;
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gray-950/90 backdrop-blur-sm pointer-events-none border-4 border-dashed border-orange-500 rounded-none">
            <svg className="w-16 h-16 text-orange-400 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <p className="text-white text-xl font-bold">Drop to upload</p>
            <p className="text-gray-400 text-sm mt-1">Excel, CSV, PDF, or Word</p>
        </div>
    );
}

// ── Inner dashboard (has access to toast) ─────────────────────────────────────
function DashboardInner() {
    const router = useRouter();
    const toast  = useToast();

    const [activeSection, setActiveSection] = useState('uploads');
    const [sidebarOpen, setSidebarOpen]     = useState(true);
    const [userEmail, setUserEmail]         = useState('');
    const [dragOver, setDragOver]           = useState(false);
    const [droppedFile, setDroppedFile]     = useState(null); // passed to UploadPanel
    const dragCounter = useRef(0);

    useEffect(() => {
        try {
            const raw = localStorage.getItem('user');
            if (raw) setUserEmail(JSON.parse(raw).email || '');
        } catch { /* ignore */ }
    }, []);

    // ── Global drag-and-drop ──────────────────────────────────────────────────
    const onDragEnter = useCallback((e) => {
        e.preventDefault();
        dragCounter.current++;
        if (e.dataTransfer.types.includes('Files')) setDragOver(true);
    }, []);

    const onDragLeave = useCallback((e) => {
        e.preventDefault();
        dragCounter.current--;
        if (dragCounter.current === 0) setDragOver(false);
    }, []);

    const onDragOver = useCallback((e) => {
        e.preventDefault();
    }, []);

    const onDrop = useCallback((e) => {
        e.preventDefault();
        dragCounter.current = 0;
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (!file) return;

        // Switch to upload panel and pass the dropped file
        setActiveSection('upload');
        setDroppedFile(file);
        toast.info(`"${file.name}" ready to upload`);
    }, [toast]);

    useEffect(() => {
        window.addEventListener('dragenter', onDragEnter);
        window.addEventListener('dragleave', onDragLeave);
        window.addEventListener('dragover',  onDragOver);
        window.addEventListener('drop',      onDrop);
        return () => {
            window.removeEventListener('dragenter', onDragEnter);
            window.removeEventListener('dragleave', onDragLeave);
            window.removeEventListener('dragover',  onDragOver);
            window.removeEventListener('drop',      onDrop);
        };
    }, [onDragEnter, onDragLeave, onDragOver, onDrop]);

    // ── Sign out ──────────────────────────────────────────────────────────────
    const handleSignOut = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/auth/signin');
    };

    const handleUploadSuccess = () => {
        setActiveSection('uploads');
        toast.success('File uploaded successfully');
        setDroppedFile(null);
    };

    return (
        <div className="h-screen flex flex-col bg-gray-950 overflow-hidden">
            <DragOverlay visible={dragOver} />

            {/* ── Top bar ─────────────────────────────────────────────────── */}
            <header className="shrink-0 h-11 flex items-center justify-between px-4 border-b border-gray-800 bg-gray-950 z-20">
                <div className="flex items-center gap-2">
                    {/* Sidebar toggle */}
                    <button
                        onClick={() => setSidebarOpen(o => !o)}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-gray-800 transition"
                        title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            {sidebarOpen
                                ? <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                            }
                        </svg>
                    </button>
                    <img src="/cellextractlogo.svg" alt="CellExtract" className="h-7 w-auto" />
                    {sidebarOpen && (
                        <span className="text-gray-500 text-xs font-medium hidden sm:block">CellExtract</span>
                    )}
                </div>

                {/* Breadcrumb */}
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <span>Dashboard</span>
                    <span>›</span>
                    <span className="text-gray-300 font-medium">
                        {NAV_ITEMS.find(n => n.id === activeSection)?.label}
                    </span>
                </div>

                {/* User chip */}
                {userEmail && (
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-[10px] font-bold text-orange-400">
                            {getInitial(userEmail)}
                        </div>
                        <span className="text-gray-400 text-xs hidden sm:block truncate max-w-[140px]">{userEmail}</span>
                    </div>
                )}
            </header>

            {/* ── Body ────────────────────────────────────────────────────── */}
            <div className="flex flex-1 overflow-hidden">

                {/* Sidebar */}
                <aside className={`shrink-0 flex flex-col bg-gray-900 border-r border-gray-800 transition-all duration-200 ${sidebarOpen ? 'w-52' : 'w-14'}`}>

                    {/* Nav items */}
                    <nav className="flex flex-col gap-0.5 px-2 pt-3">
                        {NAV_ITEMS.map(item => {
                            const active = activeSection === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => setActiveSection(item.id)}
                                    title={!sidebarOpen ? item.label : undefined}
                                    className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition text-left w-full group ${
                                        active
                                            ? 'bg-orange-500/15 text-orange-400 border border-orange-500/30'
                                            : 'text-gray-400 hover:text-white hover:bg-gray-800 border border-transparent'
                                    }`}
                                >
                                    <span className="shrink-0">{item.icon}</span>
                                    {sidebarOpen && (
                                        <span className="truncate">{item.label}</span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Spacer */}
                    <div className="flex-1" />

                    {/* Tip box — only when expanded */}
                    {sidebarOpen && (
                        <div className="mx-2 mb-2">
                            <div className="bg-gray-800/60 border border-gray-700 rounded-xl p-3 text-xs text-gray-400">
                                <p className="font-semibold text-gray-300 mb-1">💡 Quick start</p>
                                <p>Upload a file, then go to <span className="text-indigo-300 font-medium">Use Cases</span> to run workflows on it.</p>
                            </div>
                        </div>
                    )}

                    {/* User profile section */}
                    <div className={`border-t border-gray-800 p-2 ${sidebarOpen ? '' : 'flex justify-center'}`}>
                        {sidebarOpen ? (
                            <div className="flex items-center gap-2 px-1 py-1">
                                <div className="w-7 h-7 rounded-full bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-[11px] font-bold text-orange-400 shrink-0">
                                    {getInitial(userEmail)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-gray-300 text-xs font-medium truncate">{userEmail || 'User'}</p>
                                    <button
                                        onClick={handleSignOut}
                                        className="text-[10px] text-gray-600 hover:text-red-400 transition"
                                    >
                                        Sign out
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                onClick={handleSignOut}
                                title="Sign out"
                                className="w-8 h-8 rounded-full bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-[11px] font-bold text-orange-400 hover:bg-red-500/20 hover:border-red-500/40 hover:text-red-400 transition"
                            >
                                {getInitial(userEmail)}
                            </button>
                        )}
                    </div>
                </aside>

                {/* Main content */}
                <main className="flex-1 overflow-hidden flex flex-col">
                    {activeSection === 'uploads' && <UploadsView />}
                    {activeSection === 'upload'  && (
                        <UploadPanel
                            onUploadSuccess={handleUploadSuccess}
                            droppedFile={droppedFile}
                            onDroppedFileConsumed={() => setDroppedFile(null)}
                        />
                    )}
                    {activeSection === 'usecases' && <UseCasesView />}
                </main>
            </div>

            {/* ── Status bar ──────────────────────────────────────────────── */}
            <StatusBar activeSection={activeSection} />

            {/* ── Toast notifications ──────────────────────────────────────── */}
            <ToastContainer />
        </div>
    );
}

// ── Root export wrapped in ToastProvider ──────────────────────────────────────
export default function Dashboard() {
    return (
        <ToastProvider>
            <DashboardInner />
        </ToastProvider>
    );
}
