import React, { useEffect, useState } from 'react';

/**
 * StatusBar
 * Thin desktop-style bottom bar: user info · active context · security badge.
 * Sits at the very bottom of the dashboard layout.
 */
export default function StatusBar({ activeSection, activeFile }) {
    const [userEmail, setUserEmail] = useState('');
    const [time, setTime]           = useState('');

    useEffect(() => {
        try {
            const raw = localStorage.getItem('user');
            if (raw) {
                const u = JSON.parse(raw);
                setUserEmail(u.email || '');
            }
        } catch { /* ignore */ }
    }, []);

    // Live clock — updates every minute
    useEffect(() => {
        const fmt = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        setTime(fmt());
        const id = setInterval(() => setTime(fmt()), 30_000);
        return () => clearInterval(id);
    }, []);

    const sectionLabel = {
        uploads:  'My Uploads',
        upload:   'Upload File',
        usecases: 'Use Cases',
    }[activeSection] || '';

    return (
        <div className="shrink-0 h-6 flex items-center justify-between px-4 bg-gray-950 border-t border-gray-800/70 select-none">

            {/* Left — user */}
            <div className="flex items-center gap-3">
                {userEmail && (
                    <span className="flex items-center gap-1.5 text-[10px] text-gray-600">
                        <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        {userEmail}
                    </span>
                )}

                {sectionLabel && (
                    <>
                        <span className="text-gray-800 text-[10px]">|</span>
                        <span className="text-[10px] text-gray-600">{sectionLabel}</span>
                    </>
                )}

                {activeFile && (
                    <>
                        <span className="text-gray-800 text-[10px]">›</span>
                        <span className="text-[10px] text-gray-500 truncate max-w-[200px]">{activeFile}</span>
                    </>
                )}
            </div>

            {/* Centre — security badge */}
            <div className="flex items-center gap-1.5">
                <svg className="w-2.5 h-2.5 text-green-500" viewBox="0 0 24 24" fill="currentColor">
                    <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" />
                </svg>
                <span className="text-[10px] text-green-600 font-medium">Your data never leaves this device</span>
            </div>

            {/* Right — time + version */}
            <div className="flex items-center gap-3">
                <span className="text-[10px] text-gray-700 tabular-nums">{time}</span>
                <span className="text-[10px] text-gray-700">CellExtract v1.0</span>
            </div>
        </div>
    );
}
