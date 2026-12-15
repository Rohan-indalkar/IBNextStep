import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// Controlled toast — parent owns { message, type } state and passes
// onDismiss. type: 'success' | 'error'.
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div
      style={{
        maxWidth: 'calc(100vw - 40px)',
        overflowWrap: 'anywhere',
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 1000,
      }}
    >
      <div role="status">
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              style={{
                padding: '12px 18px',
                borderRadius: 'var(--radius-sm)',
                fontSize: 14,
                fontWeight: 600,
                color: '#fff',
                background: toast.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                maxWidth: 320,
              }}
            >
              {toast.message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
