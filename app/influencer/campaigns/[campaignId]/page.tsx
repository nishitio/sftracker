"use client"
import React, { useEffect, useState } from 'react'

export default function CampaignBriefPage({ params }: { params: { campaignId: string } }) {
  const { campaignId } = params
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [campaign, setCampaign] = useState<any>(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(null)
    fetch(`/api/influencer/campaigns/${campaignId}`)
      .then(async (res) => {
        if (!mounted) return
        if (!res.ok) {
          const j = await res.json().catch(() => ({}))
          throw new Error(j?.error || 'Failed to load')
        }
        const j = await res.json()
        setCampaign(j.campaign)
      })
      .catch((e: any) => setError(e?.message || 'Failed to load'))
      .finally(() => setLoading(false))
    return () => { mounted = false }
  }, [campaignId])

  return (
    <div>
      <h1>Campaign Brief</h1>
      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <div style={{ color: 'red' }}>{error}</div>
      ) : campaign ? (
        <div style={{ background: 'white', padding: 16, borderRadius: 8, border: '1px solid #e5e7eb' }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{campaign.title}</div>
          <div style={{ color: '#666' }}>Brand: {campaign.brandName}</div>
          <div style={{ marginTop: 12 }}>{campaign.description || 'No description provided.'}</div>
          <div style={{ marginTop: 12, color: '#666' }}>
            {campaign.startDate ? (<span>Starts: {new Date(campaign.startDate).toLocaleDateString()}</span>) : null}
            {' '}
            {campaign.endDate ? (<span>Ends: {new Date(campaign.endDate).toLocaleDateString()}</span>) : null}
          </div>
        </div>
      ) : (
        <p>Not found</p>
      )}
    </div>
  )
}
