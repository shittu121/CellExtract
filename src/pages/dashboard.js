import React, { useState } from 'react';
import Link from 'next/link';
import UploadsView from '@/components/dashboard/UploadsView';
import UploadPanel from '@/components/dashboard/UploadPanel';

import { FolderIcon, UploadIcon } from '@/components/icons';

const NAV_ITEMS = [
  { id: 'uploads', label: 'My Uploads', icon: <FolderIcon /> },
  { id: 'upload', label: 'Upload File', icon: <UploadIcon /> },
];

export default function Dashboard() {
  const [activeSection, setActiveSection] = useState('uploads');

  // When a new file is successfully uploaded, switch to My Uploads view
  const handleUploadSuccess = () => {
    setActiveSection('uploads');
  };

  return (
    <div className="h-screen flex flex-col bg-gray-950 overflow-hidden">
      {/* Top Bar */}
      <header className="flex-shrink-0 h-14 flex items-center justify-between px-6 border-b border-gray-800 bg-gray-950/95 backdrop-blur-sm z-20">
        <div className="flex items-center gap-3">
          <img src="/cellextractlogo.svg" alt="CellExtract" className="h-9 w-auto" />
          <span className="text-gray-600 text-sm">|</span>
          <span className="text-gray-400 text-sm font-medium">Dashboard</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-gray-400 hover:text-white text-sm transition">
            ← Home
          </Link>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-56 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col py-4">
          <nav className="flex flex-col gap-1 px-3">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left w-full ${activeSection === item.id
                  ? 'bg-orange-500/15 text-orange-400 border border-orange-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {/* Bottom hint */}
          <div className="mt-auto px-4">
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-3 text-xs text-gray-400">
              <p className="font-semibold text-gray-300 mb-1">💡 Tip</p>
              <p>Enter the exact sheet name to import data from a specific Excel sheet.</p>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-hidden flex flex-col">
          {activeSection === 'uploads' && <UploadsView />}
          {activeSection === 'upload' && <UploadPanel onUploadSuccess={handleUploadSuccess} />}
        </main>
      </div>
    </div>
  );
}
