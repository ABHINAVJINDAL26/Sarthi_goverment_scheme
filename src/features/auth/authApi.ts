const BASE = '/api/auth'

export interface SendOtpResult {
  mobileNumber: string
  expiresInSeconds: number
  devOtp?: string
}

export interface VerifyOtpResult {
  token: string
  user: { id: string; mobileNumber: string; preferredLanguage: string }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = await res.json()
  if (!json.success) throw new Error(json.message || 'Something went wrong')
  return json.data as T
}

export const sendOtp = (mobileNumber: string) =>
  post<SendOtpResult>('/otp/send', { mobileNumber })

export const verifyOtp = (mobileNumber: string, otp: string) =>
  post<VerifyOtpResult>('/otp/verify', { mobileNumber, otp })
