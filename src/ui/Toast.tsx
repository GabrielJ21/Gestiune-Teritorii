import { AlertCircle, CheckCircle2 } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) {
    return null;
  }

  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-toast-in fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium shadow-lg backdrop-blur-md ${
        isError
          ? 'border-rose-500/30 bg-rose-950/95 text-rose-100'
          : 'border-slate-700/80 bg-slate-900/95 text-white dark:border-zinc-700 dark:bg-zinc-100/95 dark:text-zinc-950'
      }`}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 dark:text-emerald-600" />
      )}
      <span className="truncate">{toast.text}</span>
    </div>
  );
}
