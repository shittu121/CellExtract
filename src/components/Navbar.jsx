import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'

const Navbar = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    router.push('/auth/signin');
  };

  return (
    <div className='w-full bg-gray-900 border-b border-gray-800 px-6 py-3 shadow-lg'>
      <div className='flex items-center justify-between'>
        {/* Logo & Title */}
        <Link href="/" className='flex items-center gap-3 cursor-pointer'>
          <div className='w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center'>
            <span className='text-white font-bold text-sm'>CE</span>
          </div>
          <h1 className='text-lg font-bold text-white'>CellExtract</h1>
        </Link>

        {/* Desktop Navigation - Hidden on small screens */}
        <nav className='hidden md:flex items-center gap-6'>
          <Link href="/" className='text-sm text-gray-300 hover:text-white transition'>
            Home
          </Link>
          <Link href="/dashboard" className='text-sm text-gray-300 hover:text-white transition'>
            Dashboard
          </Link>
          <Link href="#" className='text-sm text-gray-300 hover:text-white transition'>
            Docs
          </Link>

          {isAuthenticated ? (
            <button
              onClick={handleSignOut}
              className='text-sm text-white bg-red-600 px-4 py-1.5 rounded-md hover:bg-red-700 transition'
            >
              Sign Out
            </button>
          ) : (
            <div className='flex items-center gap-4 border-l border-gray-700 pl-4'>
              <Link href="/auth/signin" className='text-sm text-gray-300 hover:text-white transition'>
                Sign In
              </Link>
              <Link href="/auth/signup" className='text-sm text-white bg-orange-600 px-4 py-1.5 rounded-md hover:bg-orange-700 transition'>
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </div>
  )
}

export default Navbar