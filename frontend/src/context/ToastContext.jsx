import { createContext, useContext, useState, useCallback } from 'react';
import { Check, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  const toast = {
    success: (msg) => showToast(msg, 'success'),
    error: (msg) => showToast(msg, 'error'),
    info: (msg) => showToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => {
          const accent = {
            success: { bar: 'bg-[#174E3C]', icon: Check, tag: 'OK' },
            error: { bar: 'bg-[#D9381E]', icon: AlertTriangle, tag: 'ERR' },
            info: { bar: 'bg-[#141311]', icon: Info, tag: 'NOTE' },
          }[t.type];
          const Icon = accent.icon;

          return (
            <div
              key={t.id}
              className="pointer-events-auto flex items-stretch bg-[#141311] text-[#FAF9F6] border border-[#141311] shadow-[4px_4px_0_#D9381E] overflow-hidden"
            >
              <div className={`w-10 shrink-0 ${accent.bar} flex flex-col items-center justify-center gap-0.5`}>
                <Icon className="h-4 w-4 text-[#FAF9F6]" />
              </div>
              <div className="flex-1 px-3.5 py-3 flex items-start gap-2.5">
                <div className="flex-1 min-w-0">
                  <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#D9381E] block">
                    {accent.tag} // DISPATCH
                  </span>
                  <p className="text-xs font-medium leading-snug text-[#FAF9F6] mt-0.5">{t.message}</p>
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  className="text-[#FAF9F6]/45 hover:text-[#D9381E] transition-colors shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
