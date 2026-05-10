import { useState } from 'react'

interface AccessKeysProps {
  accessToken: string | null
  email: string | null
}

export default function AccessKeys({ accessToken, email }: AccessKeysProps) {
  const [showToken, setShowToken] = useState(false)
  const [copied, setCopied] = useState(false)

  const copyToClipboard = () => {
    if (accessToken) {
      navigator.clipboard.writeText(accessToken)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const downloadAsJson = () => {
    if (accessToken && email) {
      const data = {
        email,
        accessToken,
        generatedAt: new Date().toISOString(),
        expiresAt: 'Check with API',
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `access-key-${email}.json`
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="access-keys-container">
      <h2>Access Keys</h2>
      <p className="subtitle">Manage your API access tokens</p>

      <div className="key-card">
        <div className="key-header">
          <h3>Current Access Token</h3>
          <span className="email-badge">{email}</span>
        </div>

        <div className="token-display">
          <input
            type={showToken ? 'text' : 'password'}
            value={accessToken || ''}
            readOnly
            className="token-input"
          />
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowToken(!showToken)}
            title={showToken ? 'Hide token' : 'Show token'}
          >
            {showToken ? '👁️' : '👁️‍🗨️'}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={copyToClipboard}
            title="Copy token"
          >
            {copied ? '✓' : '📋'}
          </button>
        </div>

        <div className="key-actions">
          <button
            type="button"
            className="action-btn secondary"
            onClick={downloadAsJson}
          >
            Download as JSON
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={() => alert('Token refresh coming soon')}
          >
            Regenerate Token (Coming Soon)
          </button>
        </div>

        <div className="usage-hint">
          <p>Use this token to authenticate API requests:</p>
          <code>
            Authorization: Bearer {'{token}'}
          </code>
        </div>
      </div>
    </div>
  )
}
