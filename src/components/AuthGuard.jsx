import React, { useEffect } from 'react';
import { useRouter } from 'next/router';

const PUBLIC_PATHS = ['/auth/signin', '/auth/signup', '/'];

export default function AuthGuard({ children }) {
    const router = useRouter();

    useEffect(() => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const path = router.pathname;

        // Check if the current path is protected
        const isPublicPath = PUBLIC_PATHS.includes(path);

        if (!token && !isPublicPath) {
            console.log(`[AuthGuard] Protected path detected: ${path}, redirecting to sign-in.`);
            router.push(`/auth/signin?msg=${encodeURIComponent('Please sign in to continue')}`);
        }
    }, [router.pathname, router]);

    return children;
}
