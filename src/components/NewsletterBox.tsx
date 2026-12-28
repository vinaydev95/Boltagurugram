'use client';

import { useState } from 'react';

interface NewsletterBoxProps {
  variant?: 'sidebar' | 'footer';
}

/** Database-backed newsletter subscription widget shared across footer and article sidebars. */
export default function NewsletterBox({ variant = 'sidebar' }: NewsletterBoxProps) {
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), source: variant }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not subscribe. Please try again.');
      } else {
        setStatusMessage(data.message || 'Subscribed successfully!');
        setEmail('');
      }
    } catch {
      setErrorMessage('Network error. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  if (variant === 'footer') {
    return (
      <div>
        <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: '0 0 0.75rem 0' }}>
          Subscribe to our newsletter for daily updates.
        </p>
        {statusMessage ? (
          <div style={{ color: '#10b981', fontSize: '0.9rem', fontWeight: 'bold', padding: '0.5rem 0' }}>
            ✓ {statusMessage}
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', maxWidth: '320px' }}>
            <input
              type="email"
              required
              placeholder="Your email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              style={{
                padding: '0.65rem 0.9rem',
                borderRadius: '6px 0 0 6px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                color: '#f8fafc',
                outline: 'none',
                width: '100%',
                fontSize: '0.875rem',
              }}
            />
            <button
              type="submit"
              disabled={submitting}
              style={{
                backgroundColor: submitting ? '#6b7280' : 'var(--primary-color)',
                color: 'white',
                border: 'none',
                padding: '0.65rem 1.25rem',
                borderRadius: '0 6px 6px 0',
                fontWeight: 'bold',
                cursor: submitting ? 'not-allowed' : 'pointer',
                flexShrink: 0,
                fontSize: '0.875rem',
                transition: 'background-color 0.2s',
              }}
            >
              {submitting ? '...' : 'Join'}
            </button>
          </form>
        )}
        {errorMessage && (
          <p style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '0.4rem' }}>{errorMessage}</p>
        )}
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#111827', color: 'white', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
      <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Never Miss an Update</h3>
      <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: '1rem' }}>
        Get breaking news delivered straight to your inbox.
      </p>
      {statusMessage ? (
        <div style={{ color: '#10b981', fontSize: '0.95rem', fontWeight: 'bold', padding: '0.75rem 0' }}>
          ✓ {statusMessage}
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '4px',
              border: 'none',
              marginBottom: '0.5rem',
              outline: 'none',
              boxSizing: 'border-box',
              color: '#111827',
            }}
          />
          <button
            type="submit"
            disabled={submitting}
            style={{
              width: '100%',
              backgroundColor: submitting ? '#6b7280' : 'var(--primary-color)',
              color: 'white',
              border: 'none',
              padding: '0.75rem',
              borderRadius: '4px',
              fontWeight: 'bold',
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
      )}
      {errorMessage && (
        <p style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '0.5rem', marginBottom: 0 }}>{errorMessage}</p>
      )}
    </div>
  );
}
