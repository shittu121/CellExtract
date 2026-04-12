import React, { useState } from 'react';
import ValidationSetup from './ValidationSetup';
import ValidationResults from './ValidationResults';

/**
 * DataValidation
 *
 * Orchestrates the two-step Data Validation flow:
 *   step='setup'   → ValidationSetup  (pick file, columns, error msg)
 *   step='results' → ValidationResults (browse / filter / lookup)
 *
 * Props
 * ─────
 * onBack()  → go back to Use Cases grid
 */
export default function DataValidation({ onBack }) {
    const [step, setStep] = useState('setup');
    const [config, setConfig] = useState(null);
    const [validatedRows, setValidatedRows] = useState(null);

    const handleRun = (cfg, rows) => {
        setConfig(cfg);
        setValidatedRows(rows);
        setStep('results');
    };

    if (step === 'results') {
        return (
            <ValidationResults
                config={config}
                validatedRows={validatedRows}
                onBack={() => setStep('setup')}
                onBackToUseCases={onBack}
            />
        );
    }

    return <ValidationSetup onBack={onBack} onRun={handleRun} />;
}
