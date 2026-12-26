import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { Alert } from '../components/ui.jsx'
import DevQuickLogin from '../components/DevQuickLogin.jsx' // TEMPORARY dev-only quick login
import './Login.css'

// Stylized editorial wig silhouette artwork tailored to the warm neutral Sassy Strands palette.
function WigIllustration() {
  return (
    <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="ss-hair-main" x1="40" y1="24" x2="160" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5C5042" />
          <stop offset="48%" stopColor="#3A3733" />
          <stop offset="100%" stopColor="#23211E" />
        </linearGradient>
        <linearGradient id="ss-hair-sheen" x1="70" y1="30" x2="132" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#DCD7CF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ss-head" x1="100" y1="48" x2="100" y2="138" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FAF9F7" />
          <stop offset="100%" stopColor="#DCD7CF" />
        </linearGradient>
      </defs>

      {/* Soft halo ring behind wig */}
      <circle cx="100" cy="96" r="74" stroke="#BDB6AA" strokeWidth="1" strokeDasharray="3 5" opacity="0.7" />
      <circle cx="100" cy="96" r="62" fill="#FFFFFF" opacity="0.35" />

      {/* Outer flowing wig strands */}
      <path
        d="M100 26C66 26 44 50 40 84C37 110 31 134 24 156C35 162 46 164 56 161C58 148 60 132 63 116C64 134 62 156 58 172C68 174 78 172 86 168C86 149 85 130 85 112C88 122 93 128 100 128C107 128 112 122 115 112C115 130 114 149 114 168C122 172 132 174 142 172C138 156 136 134 137 116C140 132 142 148 144 161C154 164 165 162 176 156C169 134 163 110 160 84C156 50 134 26 100 26Z"
        fill="url(#ss-hair-main)"
      />

      {/* Sculpted mannequin face profile (minimal editorial silhouette) */}
      <path
        d="M72 78C72 58 84 44 100 44C116 44 128 58 128 78C128 102 116 122 100 122C84 122 72 102 72 78Z"
        fill="url(#ss-head)"
      />
      {/* Delicate neck stand */}
      <path d="M90 120V146C90 152 110 152 110 146V120" fill="#ECEAE5" opacity="0.9" />
      <path d="M78 178C86 170 114 170 122 178" stroke="#BDB6AA" strokeWidth="1.5" strokeLinecap="round" />

      {/* Center lace part & hairline */}
      <path d="M100 29V48" stroke="#F2F0EC" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      <path
        d="M100 46C86 48 76 58 70 76C65 92 61 114 55 138C51 151 45 159 38 161"
        stroke="url(#ss-hair-sheen)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M100 46C114 48 124 58 130 76C135 92 139 114 145 138C149 151 155 159 162 161"
        stroke="url(#ss-hair-sheen)"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Fine silk wave highlights */}
      <path d="M62 56C54 78 51 106 42 142" stroke="#FAF9F7" strokeWidth="1.2" strokeLinecap="round" opacity="0.35" />
      <path d="M138 56C146 78 149 106 158 142" stroke="#FAF9F7" strokeWidth="1.2" strokeLinecap="round" opacity="0.35" />
      <path d="M72 52C64 74 62 104 54 146" stroke="#FAF9F7" strokeWidth="1" strokeLinecap="round" opacity="0.22" />
      <path d="M128 52C136 74 138 104 146 146" stroke="#FAF9F7" strokeWidth="1" strokeLinecap="round" opacity="0.22" />

      {/* Minimal crown sparkle */}
      <path d="M156 34L158 40L164 42L158 44L156 50L154 44L148 42L154 40L156 34Z" fill="#5C5042" opacity="0.55" />
    </svg>
  )
}

export default function Login() {
  const { signIn } = useAuth()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  // The sign-in screen always sits at "/", so every login lands on the dashboard instead of the
  // previous user's page (which the new user may not have access to).
  useEffect(() => { if (pathname !== '/') navigate('/', { replace: true }) }, [pathname, navigate])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError(null)
    try { await signIn(login, password) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="landing">
      {/* Subtle flowing silk hair waves across the background */}
      <svg className="landing-waves" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-80 220C220 120 440 340 760 220C1080 100 1240 280 1520 190" stroke="#BDB6AA" strokeWidth="1.2" />
        <path d="M-80 250C240 150 460 370 780 250C1100 130 1260 310 1520 220" stroke="#BDB6AA" strokeWidth="0.9" opacity="0.7" />
        <path d="M-60 660C260 760 480 540 820 650C1160 760 1280 560 1500 630" stroke="#BDB6AA" strokeWidth="1.2" />
        <path d="M-60 695C280 795 500 575 840 685C1180 795 1300 595 1500 665" stroke="#BDB6AA" strokeWidth="0.9" opacity="0.7" />
      </svg>

      <header className="landing-top">
        <div className="landing-brand">
          <div className="landing-monogram" aria-hidden="true">SS</div>
          <div className="landing-brand-text">
            <strong>Sassy Strands</strong>
            <span>Hair &amp; Wig Atelier</span>
          </div>
        </div>
        <div className="landing-top-tag">Operations &amp; Production Suite</div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-eyebrow">Crafted for fine wigs &amp; virgin bundles</div>
          <h1>Silky strands,<br /><em>tracked with precision.</em></h1>
          <p className="landing-lead">
            From raw hair receiving and wefting to ventilation, curling, and final QA inspection — manage every custom wig, closure, and bundle in one calm, unified atelier system.
          </p>

          <div className="wig-showcase">
            <div className="wig-art">
              <WigIllustration />
            </div>
            <div className="wig-showcase-copy">
              <span className="wig-showcase-label">Signature Craft</span>
              <h2>Lace units, closures &amp; drawn bundles</h2>
              <p>Every piece carries a unique serial barcode from intake to dispatch, protecting quality across every station.</p>
              <div className="wig-pills">
                <span className="wig-pill">HD &amp; Transparent Lace</span>
                <span className="wig-pill">SD &amp; DD Wefts</span>
                <span className="wig-pill">Serial QA Tracked</span>
              </div>
            </div>
          </div>

          <div className="landing-features">
            <div className="landing-feature">
              <strong>Live Stock Ledger</strong>
              <span>Real-time balances across bundles, closures, and pre-packed sale sets.</span>
            </div>
            <div className="landing-feature">
              <strong>Station Flow</strong>
              <span>Barcode scans guide RSB, wefting, ventilation, curling, and QA seamlessly.</span>
            </div>
            <div className="landing-feature">
              <strong>Client Fulfillment</strong>
              <span>Track orders, allocations, official receipts, and audit trails end to end.</span>
            </div>
          </div>
        </section>

        <section className="landing-auth">
          <form className="landing-card" onSubmit={submit}>
            <div className="landing-card-head">
              <h2>Staff sign in</h2>
              <p>Enter your studio credentials to continue.</p>
            </div>
            <label className="field">
              <span>Username</span>
              <input autoFocus autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} required />
            </label>
            <label className="field">
              <span>Password</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <Alert>{error}</Alert>
            <button className="primary landing-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            <p className="landing-foot-note">Forgot your password? Ask the Owner or an Admin to reset it.</p>
          </form>
          <DevQuickLogin />
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} Sassy Strands · Atelier Operations</span>
        <div className="landing-footer-dots">
          <span>Receiving</span>
          <span>Wefting</span>
          <span>Ventilation</span>
          <span>Curling</span>
          <span>QA</span>
        </div>
      </footer>
    </div>
  )
}
