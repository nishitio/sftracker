import React, { createContext, useContext, useState, useMemo } from 'react'

type SheetContextValue = {
  open: boolean
  setOpen: (v: boolean) => void
}

const SheetContext = createContext<SheetContextValue | null>(null)

export function Sheet({ children, defaultOpen = false, open: controlledOpen, onOpenChange }: {
  children: React.ReactNode
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const open = controlledOpen ?? uncontrolledOpen
  const setOpen = (v: boolean) => {
    if (onOpenChange) onOpenChange(v)
    setUncontrolledOpen(v)
  }
  const value = useMemo(() => ({ open, setOpen }), [open])
  return <SheetContext.Provider value={value}>{children}</SheetContext.Provider>
}

export function SheetTrigger({ children, asChild }: { children: React.ReactElement, asChild?: boolean }) {
  const ctx = useContext(SheetContext)
  if (!ctx) return children
  const child = React.Children.only(children)
  const props = {
    onClick: (e: any) => {
      child.props?.onClick?.(e)
      ctx.setOpen(true)
    },
  }
  return asChild ? React.cloneElement(child, props) : <button {...props}>{children}</button>
}

export function SheetContent({ side = 'left', children, className }: { side?: 'left' | 'right', children: React.ReactNode, className?: string }) {
  const ctx = useContext(SheetContext)
  if (!ctx) return null
  if (!ctx.open) return null
  const from = side === 'left' ? { left: 0 } : { right: 0 }
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50 }} onClick={() => ctx.setOpen(false)}>
      <div
        className={className}
        style={{ position: 'absolute', top: 0, bottom: 0, width: 280, background: 'white', padding: 16, ...from }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
