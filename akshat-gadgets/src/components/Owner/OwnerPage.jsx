import { useEffect, useState } from 'react'
import ProductsEditor from './ProductsEditor.jsx'
import SliderImagesEditor from './SliderImagesEditor.jsx'
import './OwnerPage.css'

async function requestOwnerAuth(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
  })
  let result

  try {
    result = await response.json()
  } catch {
    throw new Error('Owner authentication returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(result?.error || `Owner authentication failed (${response.status}).`)
  }

  return result
}

function OwnerPage() {
  const [code, setCode] = useState('')
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrent = true
    requestOwnerAuth('/api/auth/session')
      .then(({ authenticated }) => {
        if (isCurrent) setIsUnlocked(authenticated)
      })
      .catch((sessionError) => {
        if (isCurrent) setError(sessionError.message)
      })
      .finally(() => {
        if (isCurrent) setIsCheckingSession(false)
      })

    return () => {
      isCurrent = false
    }
  }, [])

  const checkCode = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')
    try {
      await requestOwnerAuth('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      setIsUnlocked(true)
      setCode('')
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const signOut = async () => {
    setIsSigningOut(true)
    setError('')
    try {
      await requestOwnerAuth('/api/auth/logout', { method: 'POST' })
      setIsUnlocked(false)
    } catch (logoutError) {
      setError(logoutError.message)
    } finally {
      setIsSigningOut(false)
    }
  }

  if (isCheckingSession) {
    return (
      <main className="owner-page owner-access-page" aria-live="polite">
        Checking owner session…
      </main>
    )
  }

  if (!isUnlocked) {
    return (
      <main className="owner-page owner-access-page">
        <section className="owner-access-card" aria-labelledby="owner-access-title">
          <p className="owner-eyebrow">OWNER ACCESS</p>
          <h1 id="owner-access-title">Enter your access code</h1>
          <p>Enter the 6-digit code to open the owner dashboard.</p>
          <form className="owner-access-form" onSubmit={checkCode}>
            <label htmlFor="owner-access-code">6-digit numeric code</label>
            <input
              id="owner-access-code"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                setError('')
              }}
              required
            />
            {error && <p className="owner-access-error" role="alert">{error}</p>}
            <button className="owner-primary-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Checking…' : 'Continue'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="owner-page">
      <header className="owner-page-heading">
        <div className="owner-page-heading-copy">
          <p className="owner-eyebrow">STORE MANAGEMENT</p>
          <h1>Owner dashboard</h1>
          <p>Manage the images and products shown in your store.</p>
        </div>
        <button
          className="owner-secondary-button"
          type="button"
          onClick={signOut}
          disabled={isSigningOut}
        >
          {isSigningOut ? 'Signing out…' : 'Sign out'}
        </button>
      </header>
      {error && <p className="owner-access-error" role="alert">{error}</p>}
      <SliderImagesEditor />
      <ProductsEditor />
    </main>
  )
}

export default OwnerPage
