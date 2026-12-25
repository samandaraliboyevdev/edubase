import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCheckCircle, FiAlertCircle } from 'react-icons/fi';

export default function Toast({ toast }) {
  const isError = toast?.type === 'error';

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-5 right-5 z-[60] pointer-events-none"
        >
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl backdrop-blur-xl border shadow-2xl text-sm font-medium ${
              isError
                ? 'bg-[#1a0914]/95 border-rose-500/40 text-rose-200'
                : 'bg-[#07152e]/95 border-sky-400/35 text-sky-100'
            }`}
          >
            {isError ? (
              <FiAlertCircle className="text-rose-400 shrink-0" size={17} />
            ) : (
              <FiCheckCircle className="text-sky-400 shrink-0" size={17} />
            )}
            <span>{toast.message}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}