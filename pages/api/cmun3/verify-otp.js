// CMUN 3.0 email verification, step 2: check the 6-digit code against the challenge token from
// send-otp. On success, return a "verified" token that pages/api/cmun3/register.js requires,
// proving the registrant controls the email (and so whether NIET pricing applies).
//
// Before issuing it, ask the Sheet whether this inbox is already registered, so nobody pays a
// second time. That lookup is a courtesy: if the Sheet can't be reached, verification still
// succeeds, because register.js and the Apps Script refuse the duplicate at submit anyway.
import crypto from 'crypto';
import { SUPPORT_EMAIL } from '../../../lib/cmun3-config';
import { readToken, signToken } from '../../../lib/cmun3-token';

const SECRET = process.env.REGISTRATION_SECRET;
const WEBHOOK = process.env.CMUN3_WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.CMUN3_WEBHOOK_SECRET;

// Returns the existing registration ID, or '' when not registered or the Sheet can't say.
async function existingRegistration(email) {
    if (!WEBHOOK || !WEBHOOK_SECRET) return '';
    try {
        const upstream = await fetch(WEBHOOK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'check', secret: WEBHOOK_SECRET, email }),
            signal: AbortSignal.timeout(15000),
        });
        const data = await upstream.json().catch(() => null);
        if (data?.ok === true && data.registered === true) {
            return typeof data.registrationId === 'string' && /^C3-\d{3,}$/.test(data.registrationId) ? data.registrationId : 'yes';
        }
        if (data?.ok !== true) console.error('CMUN 3.0 duplicate check did not answer');
    } catch {
        console.error('CMUN 3.0 duplicate check failed');
    }
    return '';
}

export const config = {
    api: { bodyParser: { sizeLimit: '4kb' } },
};

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!SECRET || SECRET.length < 32) {
        console.error('REGISTRATION_SECRET is missing or shorter than 32 characters');
        return res.status(500).json({ error: 'Registration is not configured yet.' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const token = typeof body.token === 'string' ? body.token : '';
    const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
    if (!token || !/^\d{6}$/.test(otp)) {
        return res.status(400).json({ error: 'Please enter the 6-digit code from the email.' });
    }

    const payload = readToken(token, SECRET);
    if (!payload) {
        return res.status(400).json({ error: 'This code has expired. Please request a new one.' });
    }
    if (payload.purpose !== 'cmun3-otp' || typeof payload.email !== 'string' || typeof payload.otpHash !== 'string') {
        return res.status(400).json({ error: 'Please request a new code.' });
    }

    const expected = Buffer.from(crypto.createHmac('sha256', SECRET).update(`cmun3:${payload.email}:${otp}`).digest('hex'));
    const given = Buffer.from(payload.otpHash);
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
        return res.status(400).json({ error: 'That code is not right. Please check the email and try again.' });
    }

    const existing = await existingRegistration(payload.email);
    if (existing) {
        const id = existing === 'yes' ? '' : ` (${existing})`;
        return res.status(409).json({
            error: `This email is already registered for CMUN 3.0${id}. Only one registration is allowed per person. To change your details, write to ${SUPPORT_EMAIL}.`,
        });
    }

    // Long enough to pay on Razorpay and come back with the screenshot.
    const verifiedToken = signToken({ email: payload.email, purpose: 'cmun3-verified' }, SECRET, 2 * 60 * 60);
    return res.status(200).json({ verifiedToken, email: payload.email });
}
