import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import UploadsList from './UploadsList';
import FileViewer from './FileViewer';

export default function UploadsView() {
    const [selectedUpload, setSelectedUpload] = useState(null);

    return (
        <div className="flex-1 overflow-hidden bg-gradient-to-b from-gray-950 to-gray-900 h-full">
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
                        <UploadsList onView={(upload) => setSelectedUpload(upload)} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
