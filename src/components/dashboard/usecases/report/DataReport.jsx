/**
 * DataReport.jsx
 *
 * Orchestrator for the Generate Report use case.
 * Manages two steps:
 *   'setup'   → ReportSetup  (pick file + columns)
 *   'view'    → ReportView   (rendered report)
 */
import React, { useState } from 'react';
import ReportSetup from './ReportSetup';
import ReportView  from './ReportView';

/**
 * DataReport
 *
 * Props
 * ─────
 * onBack()  → go back to Use Cases grid
 */
export default function DataReport({ onBack, onGoToCustomReport }) {
    const [step,         setStep]         = useState('setup');
    const [upload,       setUpload]       = useState(null);
    const [selectedCols, setSelectedCols] = useState([]);
    const [report,       setReport]       = useState(null);

    const handleGenerate = (up, cols, rep) => {
        setUpload(up);
        setSelectedCols(cols);
        setReport(rep);
        setStep('view');
    };

    if (step === 'view') {
        return (
            <ReportView
                upload={upload}
                selectedCols={selectedCols}
                report={report}
                onBack={() => setStep('setup')}
                onBackToUseCases={onBack}
                onGoToCustomReport={onGoToCustomReport}
            />
        );
    }

    return <ReportSetup onBack={onBack} onGenerate={handleGenerate} />;
}
