import React, { useEffect } from 'react'
import { getRoleFromCookie } from '../lib/rbac'

export default function HomePage() {
  useEffect(() => {
    const role = getRoleFromCookie()
    const href = role === 'admin' ? '/admin/onboarding' : '/influencer/onboarding'
    if (typeof window !== 'undefined') {
      window.location.replace(href)
    }
  }, [])
  return (
    <div style={{ padding: 32 }}>
      <h1>Welcome</h1>
      <p>Redirecting to your dashboard...</p>
      <ul>
        <li><a href="/admin/onboarding">Admin Dashboard</a></li>
        <li><a href="/influencer/onboarding">Influencer Dashboard</a></li>
      </ul>
      <p style={{ marginTop: 12 }}>Tip: Set a cookie named <code>role</code> to <code>admin</code> or <code>influencer</code> to simulate RBAC.</p>
    </div>
  )
}
