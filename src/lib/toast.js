/**
 * toast.js
 * Lightweight toast notification system.
 * Use the ToastProvider at the app root, then call useToast() in any component.
 */
import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

const ToastContext = createContext(null);

let _nextId = 1;

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const timers = useRef({});

    const dismiss = useCallback((id) => {
        clearTimeout(timers.current[id]);
        delete timers.current[id];
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const toast = useCallback((message, type = 'info', duration = 3500) => {
        const id = _nextId++;
        setToasts(prev => [...prev, { id, message, type }]);
        timers.current[id] = setTimeout(() => dismiss(id), duration);
        return id;
    }, [dismiss]);

    // Convenience wrappers
    toast.success = (msg, dur) => toast(msg, 'success', dur);
    toast.error   = (msg, dur) => toast(msg, 'error',   dur ?? 5000);
    toast.warning = (msg, dur) => toast(msg, 'warning', dur);
    toast.info    = (msg, dur) => toast(msg, 'info',    dur);

    return (
        <ToastContext.Provider value={{ toast, toasts, dismiss }}>
            {children}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
    return ctx.toast;
}

export function useToasts() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToasts must be used inside <ToastProvider>');
    return { toasts: ctx.toasts, dismiss: ctx.dismiss };
}
