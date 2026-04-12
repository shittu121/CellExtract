import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import UploadsList from './UploadsList';
import FileViewer from './FileViewer';
import CreateDatasetModal from './CreateDatasetModal';
import OnboardingModal from './OnboardingModal';
import { createDataset } from '../../lib/api';

export default function UploadsView() {
    const [selectedUpload, setSelectedUpload] = useState(null);
    const [showCreate, setShowCreate] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [uploadsKey, setUploadsKey] = useState(0); // increment to force UploadsList refresh

    // Show onboarding modal only on first launch
    useEffect(() => {
        if (!localStorage.getItem('cellextract_onboarded')) {
            setShowOnboarding(true);
        }
    }, []);

    const handleCreateDataset = async ({ name, category, headers, rows }) => {
        const record = await createDataset(name, category, headers, rows);
        setShowCreate(false);
        setSelectedUpload(record);
    };

    // Load one or more sample datasets and refresh the list
    const handleLoadSamples = async (datasets) => {
        for (const ds of datasets) {
            await createDataset(ds.name, ds.category, ds.headers, ds.rows);
        }
        // Force UploadsList to re-fetch by changing its key
        setUploadsKey(k => k + 1);
    };

    return (
        <div className="flex-1 overflow-hidden bg-linear-to-b from-gray-950 to-gray-900 h-full">
            <AnimatePresence mode="wait">
                {selectedUpload ? (
                    <motion.div
                        key="viewer"
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -30 }}
                        transition={{ duration: 0.2 }}
                        className="h-full flex flex-col"
                    >
                        <FileViewer upload={selectedUpload} onBack={() => setSelectedUpload(null)} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="list"
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 30 }}
                        transition={{ duration: 0.2 }}
                        className="h-full flex flex-col"
                    >
                        <UploadsList
                            key={uploadsKey}
                            onView={(upload) => setSelectedUpload(upload)}
                            onCreateNew={() => setShowCreate(true)}
                            onLoadSamples={handleLoadSamples}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {showCreate && (
                <CreateDatasetModal
                    onSave={handleCreateDataset}
                    onClose={() => setShowCreate(false)}
                />
            )}

            {showOnboarding && (
                <OnboardingModal
                    onClose={() => setShowOnboarding(false)}
                    onLoadSamples={handleLoadSamples}
                />
            )}
        </div>
    );
}
