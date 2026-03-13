import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

function NavigationModal({ onClose }) {
  const steps = [
    {
      title: '📁 1. Dashboard & Uploads',
      desc: 'Head over to the Dashboard. Use the sidebar to navigate between your previously uploaded files and the new upload panel.'
    },
    {
      title: '📤 2. Uploading Data',
      desc: 'Select an Excel or CSV file. If it has multiple sheets, you can choose to import them all at once or pick just a single sheet. The progress bar will guide you.'
    },
    {
      title: '👀 3. Viewing & Switching',
      desc: 'Once uploaded, click "View" on any file. If you uploaded multiple sheets from one workbook, you can easily switch between them using the sheet tabs at the top.'
    },
    {
      title: '🔎 4. Filtering Data',
      desc: 'Inside the viewer, use the filter dropdown to quickly search for specific rows based on column values.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="p-6 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">How to Navigate Menu</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto max-h-[60vh]">
          {steps.map((step, idx) => (
            <div key={idx} className="flex gap-4">
              <div className="flex-1">
                <h3 className="text-orange-400 font-bold mb-1">{step.title}</h3>
                <p className="text-gray-300 text-sm leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 border-t border-gray-800 bg-gray-950/50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-sm font-semibold text-gray-300 hover:text-white border border-gray-700 hover:bg-gray-800 transition"
          >
            Got it
          </button>
          <Link
            href="/dashboard"
            className="px-5 py-2 rounded-lg text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white transition"
          >
            Go to Dashboard
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

export default function DesktopHome() {
  const [activeTab, setActiveTab] = useState('overview');
  const [showModal, setShowModal] = useState(false);

  const features = [
    {
      icon: '📊',
      title: 'Data Import',
      description: 'Import from Excel, PDF, Word, CSV, and databases'
    },
    {
      icon: '🔍',
      title: 'Smart Analysis',
      description: 'Automatically analyze and extract insights from your data'
    },
    {
      icon: '🤖',
      title: 'AI-Powered',
      description: 'Generate reports, validate records, and apply custom logic'
    },
    {
      icon: '🔗',
      title: 'Integrations',
      description: 'Connect with your favorite tools and services'
    },
    {
      icon: '⚙️',
      title: 'Customizable',
      description: 'Tailor solutions to your specific use cases'
    },
    {
      icon: '🚀',
      title: 'Scale Ready',
      description: 'Handle datasets from hundreds to millions of records'
    }
  ];

  const useCases = [
    'Customer Segmentation & Analysis',
    'Churn Detection & Reactivation',
    'Report Generation & Automation',
    'Data Validation & Verification',
    'Custom Business Logic',
    'Data Search & Query Databases'
  ];

  return (
    <div className='flex-1 bg-gradient-to-b from-gray-950 to-gray-900 overflow-auto'>
      {/* Welcome Section */}
      <div className='px-8 py-8 border-b border-gray-800 flex justify-between items-start flex-wrap gap-4'>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl"
        >
          <h1 className='text-3xl font-bold text-white mb-2'>Welcome to CellExtract</h1>
          <p className='text-gray-400 text-lg'>
            Transform your data into actionable insights with AI-powered analysis and custom solutions
          </p>
        </motion.div>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-gray-300 font-medium transition whitespace-nowrap"
        >
          <span className="text-orange-400 text-lg">💡</span> How to use
        </motion.button>
      </div>

      {/* Tab Navigation */}
      <div className='px-8 pt-6 flex gap-4 border-b border-gray-800 overflow-x-auto'>
        {['overview', 'features', 'usecases', 'startguide'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === tab
              ? 'bg-orange-500 text-white'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
          >
            {tab === 'startguide' ? 'Start Guide' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className='px-8 py-8'>
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className='space-y-6'
          >
            <div className='bg-gray-800 border border-gray-700 rounded-lg p-6'>
              <h2 className='text-xl font-bold text-white mb-3'>What is CellExtract?</h2>
              <p className='text-gray-300 leading-relaxed'>
                CellExtract is a data intelligence platform designed for businesses and teams who need to make sense of their data.
                Whether you're working with Excel spreadsheets, PDF documents, Word files, or databases, CellExtract helps you extract,
                analyze, and act on your data without complexity.
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div className='bg-gray-800 border border-gray-700 rounded-lg p-4'>
                <h3 className='text-white font-bold mb-2'>🎯 Built for Teams</h3>
                <p className='text-gray-400 text-sm'>
                  From startups to enterprises, CellExtract scales with your needs
                </p>
              </div>
              <div className='bg-gray-800 border border-gray-700 rounded-lg p-4'>
                <h3 className='text-white font-bold mb-2'>⚡ Quick Setup</h3>
                <p className='text-gray-400 text-sm'>
                  Get started in minutes, not days. No coding required
                </p>
              </div>
              <div className='bg-gray-800 border border-gray-700 rounded-lg p-4'>
                <h3 className='text-white font-bold mb-2'>🔐 Secure & Private</h3>
                <p className='text-gray-400 text-sm'>
                  Your data stays yours. Enterprise-grade security
                </p>
              </div>
              <div className='bg-gray-800 border border-gray-700 rounded-lg p-4'>
                <h3 className='text-white font-bold mb-2'>📱 Multi-Platform</h3>
                <p className='text-gray-400 text-sm'>
                  Desktop app, web, and API access to your data
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Features Tab */}
        {activeTab === 'features' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className='text-2xl font-bold text-white mb-6'>Core Features</h2>
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
              {features.map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className='bg-gray-800 border border-gray-700 rounded-lg p-5 hover:border-orange-500 transition'
                >
                  <div className='text-3xl mb-3'>{feature.icon}</div>
                  <h3 className='text-white font-bold mb-2'>{feature.title}</h3>
                  <p className='text-gray-400 text-sm'>{feature.description}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Use Cases Tab */}
        {activeTab === 'usecases' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className='text-2xl font-bold text-white mb-6'>Common Use Cases</h2>
            <div className='space-y-3'>
              {useCases.map((useCase, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className='bg-gray-800 border border-gray-700 rounded-lg p-4 flex items-center gap-3 hover:border-orange-500 transition cursor-pointer'
                >
                  <div className='w-2 h-2 bg-orange-500 rounded-full'></div>
                  <span className='text-white'>{useCase}</span>
                </motion.div>
              ))}
            </div>
            <div className='mt-6 bg-blue-900/30 border border-blue-700 rounded-lg p-4'>
              <p className='text-gray-300'>
                <span className='font-bold text-blue-400'>Have a custom use case?</span>
                {' '}Contact us to discuss your specific requirements
              </p>
            </div>
          </motion.div>
        )}

        {/* Start Guide Tab */}
        {activeTab === 'startguide' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className='text-2xl font-bold text-white mb-6'>Getting Started</h2>
            <div className='space-y-4'>
              {[
                {
                  num: '1',
                  title: 'Import Your Data',
                  desc: 'Upload files or connect to your data sources (Excel, PDF, Word, Databases)'
                },
                {
                  num: '2',
                  title: 'Configure Analysis',
                  desc: 'Set up what you want to analyze or extract from your data'
                },
                {
                  num: '3',
                  title: 'Run Processing',
                  desc: 'Let our AI-powered engine process and analyze your data'
                },
                {
                  num: '4',
                  title: 'Export Results',
                  desc: 'Get your insights in multiple formats (Excel, CSV, Report, Database)'
                },
                {
                  num: '5',
                  title: 'Integrate & Automate',
                  desc: 'Set up automations, integrations, and recurring workflows'
                }
              ].map((step, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className='bg-gray-800 border border-gray-700 rounded-lg p-5 flex gap-4'
                >
                  <div className='flex-shrink-0'>
                    <div className='flex items-center justify-center h-8 w-8 rounded-full bg-orange-500 text-white font-bold'>
                      {step.num}
                    </div>
                  </div>
                  <div>
                    <h3 className='text-white font-bold mb-1'>{step.title}</h3>
                    <p className='text-gray-400 text-sm'>{step.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className='mt-8 flex gap-4'>
              <Link href="/dashboard" className='bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-6 rounded-lg transition inline-block'>
                Start Now
              </Link>
              <button className='border border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white font-bold py-2 px-6 rounded-lg transition'>
                Contact Support
              </button>
            </div>
          </motion.div>
        )}

      </div>

      {/* Navigation Walkthrough Modal */}
      <AnimatePresence>
        {showModal && <NavigationModal onClose={() => setShowModal(false)} />}
      </AnimatePresence>
    </div>
  );
}
