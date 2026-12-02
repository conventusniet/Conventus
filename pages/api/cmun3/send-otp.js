// CMUN 3.0 email verification, step 1: generate a 6-digit code, email it via Brevo, and return a
// short-lived signed challenge token. The code itself never reaches the client, only its HMAC
// inside the token. A verified @niet.co.in email is what earns NIET pricing.
//
// Ported from the CMUN Connect flow. Mail goes out from noreply@conventusmun.com (DKIM-signed,
// DMARC-aligned): Apps Script's free-Gmail sender was filtered by NIET's Microsoft 365, so
// @niet.co.in never got the code. Uses the existing REGISTRATION_SECRET and BREVO_API_KEY;
// token purposes are CMUN 3.0-specific, so CMUN Connect tokens are not accepted here.
import crypto from 'crypto';
import { CMUN3_NAME, CMUN3_OPEN, LIMITS, SUPPORT_EMAIL } from '../../../lib/cmun3-config';
import { signToken } from '../../../lib/cmun3-token';

const SECRET = process.env.REGISTRATION_SECRET;
const BREVO_API_KEY = process.env.BREVO_API_KEY;

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const FROM = { name: 'Conventus MUN', email: 'noreply@conventusmun.com' };
// conventusmun.com has no MX record, so it cannot receive mail: point replies somewhere real.
const REPLY_TO = { name: 'Conventus MUN', email: SUPPORT_EMAIL };
const LOGO_URL = 'https://www.conventusmun.com/logo.png';

export const config = {
    api: { bodyParser: { sizeLimit: '4kb' } },
};

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const otpEmailHtml = (name, otp) => `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1C1917">
  <div style="text-align:center;padding-bottom:20px;border-bottom:1px solid #E7E5E4">
    <img src="${LOGO_URL}" alt="Conventus" width="64" height="64" style="display:inline-block" />
    <p style="margin:8px 0 0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#AA172C;font-weight:bold">Conventus MUN</p>
  </div>
  <p style="font-size:15px">Hi ${escapeHtml(name || 'there')},</p>
  <p style="font-size:15px">Your verification code for <strong>${CMUN3_NAME}</strong> registration is:</p>
  <p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#AA172C;text-align:center;margin:24px 0">${otp}</p>
  <p style="font-size:14px;color:#57534E">This code expires in 10 minutes. If you didn't request it, you can ignore this email.</p>
  <p style="font-size:12px;color:#A8A29E;margin-top:28px;border-top:1px solid #E7E5E4;padding-top:14px">
    Conventus &mdash; Model United Nations Society, NIET Greater Noida
  </p>
</div>`;

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!CMUN3_OPEN) {
        return res.status(410).json({ error: `${CMUN3_NAME} registrations are closed.` });
    }
    if (!SECRET || SECRET.length < 32) {
        console.error('REGISTRATION_SECRET is missing or shorter than 32 characters');
        return res.status(500).json({ error: 'Registration is not configured yet.' });
    }
    if (!BREVO_API_KEY) {
        console.error('BREVO_API_KEY is not configured');
        return res.status(500).json({ error: 'Email verification is not configured yet.' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, LIMITS.name) : '';
    if (!email || email.length > LIMITS.email || !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = crypto.createHmac('sha256', SECRET).update(`cmun3:${email}:${otp}`).digest('hex');
    const token = signToken({ email, otpHash, purpose: 'cmun3-otp' }, SECRET, 10 * 60);

    try {
        const upstream = await fetch(BREVO_URL, {
            method: 'POST',
            headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({
                sender: FROM,
                to: [{ email, name: name || email }],
                replyTo: REPLY_TO,
                subject: `Your ${CMUN3_NAME} verification code`,
                htmlContent: otpEmailHtml(name, otp),
            }),
            signal: AbortSignal.timeout(20000),
        });
        if (upstream.ok) return res.status(200).json({ token });

        // Out of daily credits or rate limited.
        if (upstream.status === 402 || upstream.status === 429) {
            return res.status(429).json({ error: "Today's email limit has been reached. Please try again tomorrow." });
        }
        // Brevo's code says why, e.g. "unauthorized" when the server's IP isn't in its Authorised IPs.
        const detail = await upstream.json().catch(() => null);
        console.error('Brevo send failed', upstream.status, detail?.code || '', String(detail?.message || '').slice(0, 160));
        return res.status(502).json({ error: 'Could not send the verification email. Please try again.' });
    } catch (err) {
        console.error('Brevo request failed');
        return res.status(502).json({ error: 'Could not reach the email service. Please try again.' });
    }
}
