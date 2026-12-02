// The payment part of the CMUN 3.0 form: the fee for this registrant, the Razorpay page to pay
// it on, and the confirmation screenshot the team checks by hand.
import { useRef, useState } from 'react';
import { ArrowUpRight, Upload, X } from 'lucide-react';
import { FEES, LIMITS, MAX_SCREENSHOT_CHARS, NIET_EMAIL_DOMAIN } from '../lib/cmun3-config';
import { Field, FieldError, Label } from './cmun3Fields';
const ACCEPTED = /^image\/(png|jpe?g|webp)$/;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
// Re-encoding as JPEG keeps a phone screenshot (around 3 megapixels) sharp at a few hundred KB.
const MAX_PIXELS = 4_000_000;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file could not be opened as an image.')); };
    img.src = url;
  });
}

// Returns a JPEG data URL small enough to upload, or throws.
async function toUploadable(file) {
  const { img, url } = await loadImage(file);
  try {
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (img.naturalWidth * img.naturalHeight)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.7, 0.5]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_SCREENSHOT_CHARS) return dataUrl;
    }
    throw new Error('That image is too large. Please crop it to the payment confirmation and try again.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function PaymentSection({ fee, locked, screenshot, onScreenshot, paymentId, onPaymentId, errors }) {
  const fileRef = useRef(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState('');

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileError('');
    if (!ACCEPTED.test(file.type)) {
      setFileError('Please choose a PNG, JPG or WebP image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError('That file is over 15 MB. Please crop it to the payment confirmation.');
      return;
    }
    setReading(true);
    try {
      onScreenshot(await toUploadable(file));
    } catch (err) {
      setFileError(err.message);
    } finally {
      setReading(false);
    }
  };

  if (locked) {
    return <p className="border border-dashed border-ink/25 bg-paper/50 px-4 py-5 text-sm text-ink-700">{locked}</p>;
  }

  const shotError = fileError || errors.screenshot;
  const amount = `₹${fee.amount.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-col gap-5 border border-ink/15 bg-paper/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow text-[11px] font-bold text-ink-700">Registration fee</p>
            <p className="mt-1 font-serif-display text-4xl font-bold text-primary">{amount}</p>
            <p className="mt-0.5 text-xs font-semibold text-ink-700">{fee.label}</p>
          </div>
          <a href={fee.link} target="_blank" rel="noopener noreferrer" className="btn-primary">
            Pay {amount} on Razorpay <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
        {fee.category === 'external' && (
          <p className="mt-2 text-xs text-ink-700">NIET students pay ₹{FEES.niet.amount} with a verified @{NIET_EMAIL_DOMAIN} email.</p>
        )}
      </div>

      <div>
        <Label id="screenshot-label" required>Payment screenshot</Label>
        <button
          id="screenshot"
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={reading}
          aria-labelledby="screenshot-label"
          aria-describedby={shotError ? 'screenshot-error' : undefined}
          className={`flex min-h-[160px] w-full flex-col items-center justify-center border-2 border-dashed bg-white p-4 text-center transition-colors disabled:opacity-60 ${
            shotError ? 'border-primary' : 'border-ink/25 hover:border-primary'
          }`}
        >
          {screenshot ? (
            // A plain img: next/image has nothing to optimise in a local data URL.
            <img src={screenshot} alt="Your payment screenshot" className="max-h-44 w-auto object-contain" />
          ) : (
            <>
              <Upload size={28} aria-hidden="true" className="text-primary" />
              <span className="mt-2 text-sm font-semibold text-ink">{reading ? 'Preparing…' : 'Click to upload'}</span>
              <span className="mt-1 text-xs text-ink-700">PNG, JPG or WebP</span>
            </>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" tabIndex={-1} onChange={pick} />
        {screenshot && (
          <button type="button" onClick={() => onScreenshot('')} className="mt-2 flex min-h-[32px] items-center gap-1 text-xs font-semibold text-ink-700 hover:text-primary">
            <X size={12} aria-hidden="true" /> Remove
          </button>
        )}
        {shotError && <div role="alert"><FieldError id="screenshot-error">{shotError}</FieldError></div>}
      </div>

      <Field id="paymentId" label="Razorpay payment ID" error={errors.paymentId}>
        <input
          type="text"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={LIMITS.paymentId}
          placeholder="pay_…"
          value={paymentId}
          onChange={onPaymentId}
        />
      </Field>
    </div>
  );
}
