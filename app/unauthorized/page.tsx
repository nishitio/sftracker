import React from 'react'

export default function UnauthorizedPage() {
  return (
    <div style={{ padding: 32 }}>
      <h1>Unauthorized</h1>
      <p>You do not have access to this area.</p>
      <p><a href="/">Go back</a></p>
    </div>
  )
}
