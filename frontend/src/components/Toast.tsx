import { Toast } from 'radix-ui'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => {})

/** Returns a function that briefly shows a message, such as "Contact saved". */
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<{ id: number; message: string } | null>(null)
  const nextId = useRef(0)
  const show = useCallback((message: string) => setShown({ id: nextId.current++, message }), [])

  return (
    <ToastContext value={show}>
      <Toast.Provider duration={4000} label="Message">
        {children}
        {shown && (
          <Toast.Root
            key={shown.id}
            defaultOpen
            className="animate-rise rounded-card bg-solid px-4 py-3 font-medium text-on-solid shadow-float"
          >
            <Toast.Description>{shown.message}</Toast.Description>
          </Toast.Root>
        )}
        <Toast.Viewport className="fixed right-6 bottom-6 z-50 outline-none" />
      </Toast.Provider>
    </ToastContext>
  )
}
