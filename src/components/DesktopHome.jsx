/**
 * DesktopHome.jsx
 *
 * App home screen — shown at route "/".
 *
 * Unauthenticated  → clean welcome / sign-in prompt
 * Authenticated    → functional home: recent files + quick-access use cases
 */
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { authFetch } from '@/lib/api';

// ── helpers ───────────────────────────────────────────────────────────────────

function timeAgo(isoString) {
    if (!isoString) return '';
    const diff = Date.now() - new Date(isoString).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)  return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
}

function fileExt(filename) {
    return filename?.split('.').pop()?.toUpperCase() ?? 'FILE';
}

function extColor(ext) {
    if (['XLSX', 'XLS', 'XLSB'].includes(ext)) return 'bg-green-500/15 text-green-400 border-green-500/25';
    if (ext === 'CSV') return 'bg-blue-500/15 text-blue-400 border-blue-500/25';
    return 'bg-gray-700/50 text-gray-400 border-gray-700';
}

// ── Sub-components ────────────────────────────────────────────────────────────

function RecentFileRow({ upload }) {
    const ext = fileExt(upload.filename);
    return (
        <Link
            href="/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-800 bg-gray-900 hover:border-gray-600 hover:bg-gray-900/80 transition group"
        >
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${extColor(ext)}`}>
                {ext}
            </span>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate group-hover:text-orange-300 transition">
                    {upload.filename}
                </p>
                <p className="text-[11px] text-gray-600 mt-0.5">
                    {upload.sheet_name && <span className="mr-2">{upload.sheet_name}</span>}
                    {(upload.row_count ?? 0).toLocaleString()} rows · {(upload.headers ?? []).length} cols
                </p>
            </div>
            <span className="text-[11px] text-gray-600 shrink-0">{timeAgo(upload.uploaded_at)}</span>
            <svg className="w-3.5 h-3.5 text-gray-700 group-hover:text-gray-400 transition shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
        </Link>
    );
}

function UseCaseShortcut({ href, iconBg, iconColor, iconPath, title, subtitle, badge, badgeColor }) {
    return (
        <Link
            href={href}
            className="flex items-center gap-4 px-5 py-4 rounded-xl border border-gray-800 bg-gray-900 hover:border-gray-700 hover:bg-gray-900/80 transition group"
        >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                <svg className={`w-5 h-5 ${iconColor}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={iconPath} />
                </svg>
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-bold text-white">{title}</p>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${badgeColor}`}>{badge}</span>
                </div>
                <p className="text-[11px] text-gray-500">{subtitle}</p>
            </div>
            <svg className="w-3.5 h-3.5 text-gray-700 group-hover:text-gray-400 transition shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
        </Link>
    );
}

// ── Authenticated home ────────────────────────────────────────────────────────

function AuthenticatedHome({ user }) {
    const [recentUploads, setRecentUploads] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const res  = await authFetch('/api/uploads?page=1&page_size=6');
                const json = await res.json();
                setRecentUploads(json.data?.items ?? []);
            } catch (_) {}
            finally { setLoading(false); }
        })();
    }, []);

    const greeting = () => {
        const h = new Date().getHours();
        if (h < 12) return 'Good morning';
        if (h < 17) return 'Good afternoon';
        return 'Good evening';
    };

    const firstName = user?.name?.split(' ')[0] ?? user?.email?.split('@')[0] ?? '';

    return (
        <div className="flex-1 overflow-y-auto bg-gray-950">

            {/* Top bar */}
            <div className="px-8 py-6 border-b border-gray-800 flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-white">
                        {greeting()}{firstName ? `, ${firstName}` : ''}.
                    </h1>
                    <p className="text-gray-500 text-sm mt-0.5">What would you like to do today?</p>
                </div>
                <Link
                    href="/dashboard"
                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Upload a File
                </Link>
            </div>

            <div className="px-8 py-8 grid grid-cols-1 lg:grid-cols-5 gap-8 max-w-6xl">

                {/* Left — recent files (3/5 width) */}
                <div className="lg:col-span-3 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-gray-300 uppercase tracking-wide">Recent Files</h2>
                        <Link href="/dashboard" className="text-xs text-orange-400 hover:text-orange-300 transition">
                            View all →
                        </Link>
                    </div>

                    {loading ? (
                        <div className="flex items-center gap-2 text-gray-600 text-sm py-6">
                            <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                            Loading…
                        </div>
                    ) : recentUploads.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 gap-4 border border-dashed border-gray-800 rounded-xl">
                            <svg className="w-10 h-10 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <div className="text-center">
                                <p className="text-gray-500 text-sm font-semibold">No files yet</p>
                                <p className="text-gray-700 text-xs mt-1">Upload an Excel or CSV file to get started</p>
                            </div>
                            <Link href="/dashboard" className="text-xs bg-orange-600 hover:bg-orange-500 text-white font-semibold px-4 py-2 rounded-lg transition">
                                Upload File
                            </Link>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {recentUploads.map(u => <RecentFileRow key={u.id} upload={u} />)}
                        </div>
                    )}
                </div>

                {/* Right — use cases (2/5 width) */}
                <div className="lg:col-span-2 flex flex-col gap-4">
                    <h2 className="text-sm font-bold text-gray-300 uppercase tracking-wide">Use Cases</h2>

                    <div className="flex flex-col gap-3">
                        <UseCaseShortcut
                            href="/dashboard"
                            iconBg="bg-indigo-500/10"
                            iconColor="text-indigo-400"
                            iconPath="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            title="Data Validation"
                            subtitle="Duplicate detection · Lookup · Export · Compare"
                            badge="Active"
                            badgeColor="bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
                        />
                        <UseCaseShortcut
                            href="/dashboard"
                            iconBg="bg-orange-500/10"
                            iconColor="text-orange-400"
                            iconPath="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            title="Generate Report"
                            subtitle="Completeness · Type detection · Top values"
                            badge="Active"
                            badgeColor="bg-orange-500/15 text-orange-300 border-orange-500/30"
                        />
                    </div>

                    {/* Quick stats */}
                    {!loading && recentUploads.length > 0 && (
                        <div className="mt-2 bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 flex flex-col gap-3">
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Quick Stats</p>
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500 text-xs">Files uploaded</span>
                                    <span className="text-white text-sm font-bold">{recentUploads.length}+</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500 text-xs">Total rows (recent)</span>
                                    <span className="text-white text-sm font-bold">
                                        {recentUploads.reduce((s, u) => s + (u.row_count ?? 0), 0).toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tips */}
                    <div className="bg-gray-900 border border-dashed border-gray-800 rounded-xl px-5 py-4">
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Tip</p>
                        <p className="text-gray-500 text-xs leading-relaxed">
                            Set <span className="text-gray-300">column types</span> in the file viewer before running validation — it ensures numbers and dates are compared correctly.
                        </p>
                    </div>
                </div>

            </div>
        </div>
    );
}

// ── Unauthenticated welcome screen ────────────────────────────────────────────

function WelcomeScreen() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 px-6">
            <div className="flex flex-col items-center text-center max-w-md gap-6">
                <img src="/cellextractlogo.svg" alt="CellExtract" className="h-16 w-auto" />

                <div>
                    <h1 className="text-2xl font-bold text-white mb-2">CellExtract</h1>
                    <p className="text-gray-500 text-sm leading-relaxed">
                        Upload Excel and CSV files, clean your data, detect duplicates, and generate column-level reports — all without writing a single formula.
                    </p>
                </div>

                <div className="flex flex-col gap-3 w-full">
                    <Link
                        href="/auth/signin"
                        className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-2.5 rounded-xl transition text-sm text-center"
                    >
                        Sign In
                    </Link>
                    <Link
                        href="/auth/signup"
                        className="w-full border border-gray-700 hover:border-gray-500 text-gray-300 hover:text-white font-semibold py-2.5 rounded-xl transition text-sm text-center"
                    >
                        Create Account
                    </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 w-full text-left">
                    {[
                        { icon: '📁', label: 'Excel & CSV upload' },
                        { icon: '✏️', label: 'Inline data editing' },
                        { icon: '🧪', label: 'Duplicate detection' },
                        { icon: '📊', label: 'Column statistics' },
                    ].map(f => (
                        <div key={f.label} className="flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-lg px-3 py-2.5">
                            <span className="text-base">{f.icon}</span>
                            <span className="text-gray-400 text-xs font-medium">{f.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ── Root ──────────────────────────────────────────────────────────────────────

export default function DesktopHome() {
    const [authState, setAuthState] = useState('loading'); // 'loading' | 'auth' | 'guest'
    const [user, setUser]           = useState(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        if (token) {
            setUser(userData ? JSON.parse(userData) : {});
            setAuthState('auth');
        } else {
            setAuthState('guest');
        }
    }, []);

    if (authState === 'loading') {
        return (
            <div className="flex-1 flex items-center justify-center bg-gray-950">
                <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (authState === 'guest') return <WelcomeScreen />;
    return <AuthenticatedHome user={user} />;
}
