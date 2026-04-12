import React, { useState } from 'react';
import DeltaSetup from './DeltaSetup';
import DeltaResults from './DeltaResults';
import { computeDelta } from './deltaLogic';

/**
 * DeltaReport
 * Orchestrator for the Change / Delta Report use case.
 * Manages the setup → results flow.
 *
 * Props:
 *   onBack () => void — return to use cases grid
 */
export default function DeltaReport({ onBack }) {
    const [delta, setDelta]               = useState(null);
    const [baseUpload, setBaseUpload]     = useState(null);
    const [compareUpload, setCompareUpload] = useState(null);

    const handleRun = ({ baseUpload, compareUpload, keyColumns, baseRows, compareRows }) => {
        const result = computeDelta(baseRows, compareRows, keyColumns);
        setBaseUpload(baseUpload);
        setCompareUpload(compareUpload);
        setDelta(result);
    };

    const handleBack = () => {
        if (delta) {
            // Go back to setup (clear results)
            setDelta(null);
            setBaseUpload(null);
            setCompareUpload(null);
        } else {
            onBack();
        }
    };

    // Header bar shared across both steps
    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Top bar */}
            <div className="shrink-0 px-6 py-4 border-b border-gray-800 bg-gray-950 flex items-center gap-3">
                <button
                    onClick={handleBack}
                    className="text-gray-400 hover:text-white transition p-1.5 rounded-lg hover:bg-gray-800"
                    title={delta ? 'Back to setup' : 'Back to use cases'}
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-teal-500/15 rounded-lg flex items-center justify-center">
                        <svg className="w-4 h-4 text-teal-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="text-white font-bold text-sm">Change / Delta Report</h1>
                        <p className="text-gray-500 text-xs">
                            {delta ? 'Comparison complete' : 'Configure comparison'}
                        </p>
                    </div>
                </div>

                {/* Step indicator */}
                <div className="ml-auto flex items-center gap-2 text-xs">
                    <span className={`px-2.5 py-1 rounded-full font-semibold ${!delta ? 'bg-teal-500/20 text-teal-300' : 'bg-gray-800 text-gray-500'}`}>
                        1 Setup
                    </span>
                    <svg className="w-3 h-3 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                    <span className={`px-2.5 py-1 rounded-full font-semibold ${delta ? 'bg-teal-500/20 text-teal-300' : 'bg-gray-800 text-gray-500'}`}>
                        2 Results
                    </span>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden">
                {delta ? (
                    <DeltaResults
                        delta={delta}
                        baseUpload={baseUpload}
                        compareUpload={compareUpload}
                        onBack={() => { setDelta(null); setBaseUpload(null); setCompareUpload(null); }}
                    />
                ) : (
                    <DeltaSetup onRun={handleRun} />
                )}
            </div>
        </div>
    );
}
