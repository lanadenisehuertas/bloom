import { Posy } from './Posy'
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react'

type ToastInput = { message: string; undo?: () => void | Promise<void> }
type ToastState = ToastInput & { id: number }

const ToastContext = createContext<(t: ToastInput) => void>(() => {})

/** Confirms a write the user just made ("Logged 2 cups of water"), with an Undo
 *  where the action can be reversed. Polite live region: never steals focus. */
export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const show = useCallback((t: ToastInput) => {
    setToast({ ...t, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), toast.undo ? 5000 : 3000)
    return () => clearTimeout(timer.current)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
        style={{ bottom: 'calc(max(env(safe-area-inset-bottom), 0.5rem) + 5.25rem)' }}
      >
        {toast && (
          <div
            key={toast.id}
            role="status"
            className="toast-in pointer-events-auto flex min-h-[52px] w-full max-w-md items-center justify-between gap-3 rounded-chip bg-ink-900 py-1.5 pl-4 pr-1.5 text-[15px] font-medium text-white"
          >
            <span className="flex items-center gap-2">
              <Posy mood="ready" size={36} greet="nod" className="-ml-1 shrink-0" />
              {toast.message}
            </span>
            {toast.undo && (
              <button
                type="button"
                onClick={async () => {
                  const undo = toast.undo
                  setToast(null)
                  await undo?.()
                }}
                className="min-h-[44px] shrink-0 rounded-full px-4 font-bold text-sun underline-offset-4 active:underline"
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
