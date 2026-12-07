import { useState } from 'react'
import { sendOtp, verifyOtp } from './authApi'
import { useAuth } from './useAuth'
import { navigate } from '../../lib/router'
import './login.css'

type Step = 'phone' | 'otp'

export default function LoginPage() {
  const { login } = useAuth()
  const [step, setStep] = useState<Step>('phone')
  const [mobile, setMobile] = useState('')
  const [otp, setOtp] = useState('')
  const [devOtp, setDevOtp] = useState<string | undefined>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }
    setLoading(true); setError('')
    try {
      const res = await sendOtp(mobile)
      setDevOtp(res.devOtp)
      setStep('otp')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not send OTP. Try again.')
    } finally { setLoading(false) }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    if (!/^\d{6}$/.test(otp)) {
      setError('OTP must be 6 digits.')
      return
    }
    setLoading(true); setError('')
    try {
      const res = await verifyOtp(mobile, otp)
      login(res.token, { id: res.user.id, mobileNumber: res.user.mobileNumber })
      navigate('/')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Incorrect OTP. Try again.')
    } finally { setLoading(false) }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__icon" aria-hidden="true">🔐</div>
        <h1 className="login-card__title">
          {step === 'phone' ? 'Sign in to Sarthi' : 'Enter OTP'}
        </h1>
        <p className="login-card__sub">
          {step === 'phone'
            ? 'We will send a one-time password to your mobile number.'
            : <>OTP sent to <strong>+91 {mobile}</strong>. Valid for 5 minutes.</>
          }
        </p>

        {step === 'phone' ? (
          <form onSubmit={handleSend} noValidate>
            <label className="login-label" htmlFor="mobile">Mobile number</label>
            <div className="login-input-row">
              <span className="login-prefix">+91</span>
              <input
                id="mobile"
                className="login-input"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="98765 43210"
                value={mobile}
                onChange={e => { setMobile(e.target.value.replace(/\D/g, '')); setError('') }}
                autoFocus
                autoComplete="tel-national"
              />
            </div>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-btn" type="submit" disabled={loading}>
              {loading ? 'Sending…' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} noValidate>
            <label className="login-label" htmlFor="otp">6-digit OTP</label>
            <input
              id="otp"
              className="login-input login-input--otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="• • • • • •"
              value={otp}
              onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setError('') }}
              autoFocus
              autoComplete="one-time-code"
            />
            {devOtp && (
              <p className="login-dev-hint">
                Dev mode — OTP: <strong>{devOtp}</strong>
              </p>
            )}
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-btn" type="submit" disabled={loading}>
              {loading ? 'Verifying…' : 'Verify & sign in'}
            </button>
            <button
              type="button"
              className="login-link"
              onClick={() => { setStep('phone'); setOtp(''); setError('') }}
            >
              ← Change number
            </button>
          </form>
        )}

        <p className="login-note">
          Sarthi never asks for money or passwords. OTPs are for sign-in only.
        </p>
      </div>
    </div>
  )
}
