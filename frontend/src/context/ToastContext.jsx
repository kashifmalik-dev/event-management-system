import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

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
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => {
          const config = {
            success: { Icon: CheckCircle2, iconClass: 'text-[#1F6E52]', borderClass: 'border-[#CCE4D9]' },
            error: { Icon: AlertCircle, iconClass: 'text-[#9B2C3B]', borderClass: 'border-[#EBC8CE]' },
            info: { Icon: Info, iconClass: 'text-[#5C5852]', borderClass: 'border-[#E6E2DC]' },
          }[t.type];
          const Icon = config.Icon;

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl bg-white border ${config.borderClass} px-4 py-3.5 shadow-[0_10px_30px_-8px_rgba(28,27,24,0.18)] transition-all duration-200`}
            >
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${config.iconClass}`} />
              <p className="text-sm font-medium leading-snug text-[#1C1B18] flex-1">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="text-[#8C877E] hover:text-[#1C1B18] transition-colors shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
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
