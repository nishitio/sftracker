import React from 'react'

export function Badge({ children, className, variant = 'secondary' }: { children?: React.ReactNode, className?: string, variant?: 'secondary' | 'destructive' | 'default' }) {
  const bg = variant === 'destructive' ? '#fee2e2' : variant === 'default' ? '#111827' : '#e5e7eb'
  const color = variant === 'default' ? 'white' : '#111827'
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 6px', borderRadius: 999, background: bg, color, fontSize: 12 }}>
      {children}
    </span>
  )
}
