import { useState } from 'react'
import ProductsEditor from './ProductsEditor.jsx'
import SliderImagesEditor from './SliderImagesEditor.jsx'
import './OwnerPage.css'

const ownerAccessCode = '527710'

function OwnerPage() {
  const [code, setCode] = useState('')
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [error, setError] = useState('')

  const checkCode = (event) => {
    event.preventDefault()

    if (code === ownerAccessCode) {
      setIsUnlocked(true)
      setError('')
      return
    }

    setError('Wrong code. Please try again.')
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
            <button className="owner-primary-button" type="submit">Continue</button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="owner-page">
      <header className="owner-page-heading">
        <p className="owner-eyebrow">STORE MANAGEMENT</p>
        <h1>Owner dashboard</h1>
        <p>Manage the images and products shown in your store.</p>
      </header>
      <SliderImagesEditor />
      <ProductsEditor />
    </main>
  )
}

export default OwnerPage
