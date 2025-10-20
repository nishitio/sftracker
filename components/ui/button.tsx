import React from 'react'

export function Button({ children, onClick, variant = 'default', className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'ghost' | 'outline' | 'secondary' }) {
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    borderRadius: 6,
    border: '1px solid #e5e7eb',
    padding: '6px 10px',
    background: variant === 'default' ? '#111827' : variant === 'secondary' ? '#f3f4f6' : 'transparent',
    color: variant === 'default' ? 'white' : '#111827',
  }
  return (
    <button onClick={onClick} className={className} style={base} {...rest}>
      {children}
    </button>
  )
}
