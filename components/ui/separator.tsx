import React from 'react'

export function Separator({ className, orientation = 'horizontal' }: { className?: string, orientation?: 'horizontal' | 'vertical' }) {
  const style: React.CSSProperties = orientation === 'horizontal' ? { width: '100%', height: 1, background: '#e5e7eb' } : { width: 1, height: '100%', background: '#e5e7eb' }
  return <div className={className} style={style} />
}
