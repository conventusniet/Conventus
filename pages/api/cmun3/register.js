// CMUN 3.0 registration (one form for every committee): check the email was verified
// (send-otp / verify-otp), validate the ranked committee choices and details, work out the fee
// from the verified email and first choice, then forward everything, including the payment
// screenshot, to the Google Apps Script web app (CMUN3_WEBHOOK_URL). The script saves the
// screenshot to Drive and appends one row to the "Registrations" tab of a Google Sheet.
// Payment happens on Razorpay payment pages and is verified by hand from the screenshot.
// Setup: docs/cmun3-registration-setup.md
import {
    CMUN3_OPEN, MAX_SCREENSHOT_CHARS, SUPPORT_EMAIL, feeFor, getCommittee, readRegistration, validateRegistration,
} from '../../../lib/cmun3-config';
import { readToken } from '../../../lib/cmun3-token';

const WEBHOOK = process.env.CMUN3_WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.CMUN3_WEBHOOK_SECRET;
const OTP_SECRET = process.env.REGISTRATION_SECRET;

// The screenshot travels as base64 in the JSON body; Vercel caps request bodies at 4.5 MB.
export const config = {
    api: { bodyParser: { sizeLimit: '4mb' } },
};

const SCREENSHOT = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

const UNCONFIRMED = `We could not confirm your registration, so you are not registered yet. Your payment is safe: please try again, or write to ${SUPPORT_EMAIL} with your payment screenshot.`;

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!CMUN3_OPEN) {
        return res.status(410).json({ error: 'CMUN 3.0 registrations are closed.' });
    }
    if (!WEBHOOK || !WEBHOOK_SECRET || WEBHOOK_SECRET.length < 32 || !OTP_SECRET || OTP_SECRET.length < 32) {
        console.error('CMUN 3.0 webhook URL/secret or REGISTRATION_SECRET is not configured');
        return res.status(500).json({ error: 'Registration is not configured yet.' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    // Honeypot: the "website" field is hidden from people, so only bots fill it in.
    // Answer as if it worked so the bot has nothing to retry against.
    if (typeof body.website === 'string' && body.website.trim()) {
        return res.status(200).json({ ok: true });
    }

    const form = readRegistration(body);
    const errors = validateRegistration(form);
    const [firstError] = Object.values(errors);
    if (firstError) return res.status(400).json({ error: firstError, errors });

    // The verified token proves this session controls the email, which sets the fee.
    const verified = readToken(body.verifiedToken, OTP_SECRET);
    if (verified?.purpose !== 'cmun3-verified' || verified.email !== form.email) {
        return res.status(401).json({ error: 'Please verify your email again before registering.', errors: { email: 'Please verify your email.' } });
    }

    const screenshot = typeof body.screenshot === 'string' ? body.screenshot : '';
    if (!screenshot || screenshot.length > MAX_SCREENSHOT_CHARS || !SCREENSHOT.test(screenshot)) {
        return res.status(400).json({ error: 'Please attach a screenshot of your payment confirmation.', errors: { screenshot: 'Please attach your payment screenshot.' } });
    }

    const { answers, choices, ...fields } = form;
    const chosen = choices.map((choice) => ({ committee: getCommittee(choice.committee), portfolio: choice.portfolio }));
    // Committee-specific answers travel under their Sheet column names.
    const details = Object.fromEntries(
        chosen.flatMap(({ committee }) => committee.questions).map((q) => [q.column, answers[q.name]]),
    );
    // Worked out here from the verified email, never taken from the client.
    const fee = feeFor(verified.email, chosen[0].committee);

    try {
        const upstream = await fetch(WEBHOOK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'register',
                secret: WEBHOOK_SECRET,
                ...fields,
                // Ranked: [{ committee: 'DISEC', portfolio: 'India' }, ...]. The script refuses an
                // empty portfolio, so a committee without portfolios sends "N/A".
                choices: chosen.map(({ committee, portfolio }) => ({
                    committee: committee.code,
                    portfolio: committee.noPortfolio ? 'N/A' : portfolio,
                })),
                details,
                feeCategory: fee.category,
                feeAmount: fee.amount,
                screenshot,
            }),
            signal: AbortSignal.timeout(45000),
        });
        if (!upstream.ok) {
            console.error('CMUN 3.0 webhook responded', upstream.status);
            return res.status(502).json({ error: 'Could not save your registration. Please try again.' });
        }

        // Apps Script answers HTTP 200 even when it throws, so only a returned
        // registrationId (sent after the row is appended) proves the save.
        const data = await upstream.json().catch(() => null);
        if (data?.error === 'duplicate') {
            return res.status(409).json({
                error: `This email is already registered for CMUN 3.0. If you have paid again, or want to change your committees, write to ${SUPPORT_EMAIL} with your payment screenshot.`,
            });
        }
        if (data?.ok !== true || typeof data.registrationId !== 'string' || !/^C3-\d{3,}$/.test(data.registrationId) || data.error) {
            console.error('CMUN 3.0 webhook did not confirm the save');
            return res.status(502).json({ error: UNCONFIRMED });
        }
        // The row is saved even if Drive refuses the screenshot; the registrant is then asked to email it.
        return res.status(200).json({ ok: true, registrationId: data.registrationId, screenshotSaved: data.screenshotSaved === true });
    } catch (err) {
        console.error('CMUN 3.0 proxy request failed');
        return res.status(502).json({ error: UNCONFIRMED });
    }
}
