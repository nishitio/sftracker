"use client"
import React, { useEffect, useState } from 'react'

export default function InfluencerCampaignsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [campaigns, setCampaigns] = useState<any[]>([])

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/influencer/campaigns')
      if (!res.ok) throw new Error('Failed to load')
      const j = await res.json()
      setCampaigns(j.campaigns || [])
    } catch (e: any) {
      setError(e?.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const join = async (id: string) => {
    try {
      const res = await fetch(`/api/influencer/campaigns/${id}/join`, { method: 'POST' })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j?.error || 'Failed to join')
      }
      await load()
    } catch (e: any) {
      alert(e?.message || 'Failed to join')
    }
  }

  return (
    <div>
      <h1>Influencer • Campaigns</h1>
      <p>Discover and join available campaigns. Once joined, open the brief.</p>
      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <div style={{ color: 'red' }}>{error}</div>
      ) : campaigns.length === 0 ? (
        <p>No active campaigns available.</p>
      ) : (
        <ul style={{ display: 'grid', gap: 12, marginTop: 12 }}>
          {campaigns.map((c) => (
            <li key={c.id} style={{ border: '1px solid #e5e7eb', padding: 12, borderRadius: 8, background: 'white' }}>
              <div style={{ fontWeight: 600 }}>{c.title} <span style={{ color: '#666' }}>• {c.brandName}</span></div>
              <div style={{ color: '#555', marginTop: 4 }}>{c.description || 'No description'}</div>
              <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                {c.membership?.status === 'ACCEPTED' ? (
                  <>
                    <span style={{ color: 'green' }}>Joined</span>
                    <a href={`/influencer/campaigns/${c.id}`} style={{ textDecoration: 'underline' }}>Open Brief</a>
                  </>
                ) : (
                  <button onClick={() => join(c.id)}>Join</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
