import Link from 'next/link'
import React from 'react'

const DashboardNavbar = () => {
  return (
    <div className='w-full flex justify-between items-center px-5 py-5 shadow-2xl'>
       <img src="/logo.png" alt="logo" className='w-60' />
       <div className="flex gap-10">
        <Link href="/">Home</Link>
        <Link href="/dashboard">Dashboard</Link>
       </div>
    </div>
  )
}

export default DashboardNavbar