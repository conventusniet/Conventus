// The email field of the CMUN 3.0 form, with its one-time-code check. A verified @niet.co.in
// address is what earns NIET pricing.
import { useEffect, useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { LIMITS } from '../lib/cmun3-config';
import { FieldError, Label, inputClass } from './cmun3Fields';

const RESEND_SECONDS = 45;

export default function EmailVerification({ email, name, verifiedEmail, onEmailChange, onVerified, error }) {
  const [token, setToken] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [resendIn, setResendIn] = useState(0);

  const normalized = email.trim().toLowerCase();
  const verified = Boolean(verifiedEmail) && verifiedEmail === normalized;
  // A code only counts for the address it was sent to.
  const awaitingCode = Boolean(token) && sentTo === normalized && !verified;

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const send = async () => {
    setMessage('');
    if (!/^\S+@\S+\.\S+$/.test(normalized)) {
      setMessage('Please enter a valid email address first.');
      return;
    }
    setBusy('send');
    try {
      const res = await fetch('/api/cmun3/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized, name: name.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.token !== 'string') throw new Error(data.error || 'Could not send the code. Please try again.');
      setToken(data.token);
      setSentTo(normalized);
      setCode('');
      setResendIn(RESEND_SECONDS);
      // The code box appears in place of the send button; put the cursor in it.
      setTimeout(() => document.getElementById('emailCode')?.focus(), 0);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy('');
    }
  };

  const verify = async () => {
    setMessage('');
    if (!/^\d{6}$/.test(code.trim())) {
      setMessage('Please enter the 6-digit code from the email.');
      return;
    }
    setBusy('verify');
    try {
      const res = await fetch('/api/cmun3/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, otp: code.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.verifiedToken !== 'string') throw new Error(data.error || 'Could not verify the code. Please try again.');
      setToken('');
      onVerified(data.verifiedToken, data.email);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy('');
    }
  };

  const shown = message || error;

  return (
    <div className="sm:col-span-2">
      <Label htmlFor="email" required>Email</Label>
      {/* Side by side from sm up; on phones the button sits under the field at full width. */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          enterKeyHint="next"
          maxLength={LIMITS.email}
          placeholder="you@college.edu"
          value={email}
          onChange={onEmailChange}
          aria-required
          aria-invalid={shown ? true : undefined}
          aria-describedby={shown ? 'email-error' : undefined}
          className={`${inputClass(shown)} min-w-0 sm:flex-1`}
        />
        {verified ? (
          <span className="flex min-h-[44px] flex-shrink-0 items-center justify-center gap-1.5 border border-green-700/30 bg-green-50 px-3 text-sm font-semibold text-green-800">
            <BadgeCheck size={16} aria-hidden="true" /> Verified
          </span>
        ) : (
          !awaitingCode && (
            <button type="button" onClick={send} disabled={busy === 'send'} className="btn-ghost flex-shrink-0 px-5 disabled:opacity-60">
              {busy === 'send' ? 'Sending…' : 'Send code'}
            </button>
          )
        )}
      </div>

      {awaitingCode && (
        <div className="mt-3 border border-ink/10 bg-paper/60 p-4">
          <Label htmlFor="emailCode" required>Code sent to {sentTo}</Label>
          <div className="flex flex-wrap items-stretch gap-2">
            <input
              id="emailCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              enterKeyHint="done"
              maxLength={6}
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              // Enter here verifies the code rather than submitting the whole form.
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); verify(); } }}
              className={`${inputClass(false)} w-44 tracking-[0.3em] placeholder:tracking-normal`}
            />
            <button type="button" onClick={verify} disabled={busy === 'verify'} className="btn-primary px-5 disabled:opacity-60">
              {busy === 'verify' ? 'Checking…' : 'Verify'}
            </button>
            <button type="button" onClick={send} disabled={resendIn > 0 || busy === 'send'} className="min-h-[44px] px-1 text-sm text-ink-700 underline underline-offset-4 disabled:no-underline disabled:opacity-70">
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
            </button>
          </div>
        </div>
      )}

      {shown && <div role="alert"><FieldError id="email-error">{shown}</FieldError></div>}
    </div>
  );
}
