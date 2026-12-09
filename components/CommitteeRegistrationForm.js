// The one CMUN 3.0 registration form (pages/cmun-3/register.js), laid out like the CMUN Connect
// form: personal details with an emailed code, up to three committee preferences with a portfolio
// typed in from the matrix, MUN experience, then the fee paid on Razorpay and the screenshot.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, ArrowUpRight, CheckCircle } from 'lucide-react';
import {
  CMUN3_NAME, CMUN3_PATH, COMMITTEES, LIMITS, MATRIX_PATH, MIN_PREFERENCES, PORTFOLIO_MAX, PREFERENCE_COUNT,
  PREFERENCE_LABELS, SEPARATE_TRACK_NOTE, SUPPORT_EMAIL, canRankTogether, feeFor, getOpenCommittee, readRegistration,
  validateRegistration,
} from '../lib/cmun3-config';
import EmailVerification from './EmailVerification';
import PaymentSection from './PaymentSection';
import { Field, SectionHeading } from './cmun3Fields';

// One committee slug per preference ('' while unused).
const blankPreferences = () => Array(PREFERENCE_COUNT).fill('');

const emptyForm = () => ({
  name: '', email: '', phone: '', institution: '', year: '', course: '', city: '', state: '',
  experience: '', pastConferences: '',
  // One committee and portfolio slot per preference.
  committees: blankPreferences(), portfolios: blankPreferences(),
  answers: {}, paymentId: '', website: '',
  // From verify-otp: the address it proves, and the token the API checks.
  verification: { email: '', token: '' },
});

// Registrants leave for Razorpay mid-form, so progress is kept for this tab (not the screenshot).
const STORAGE_KEY = 'cmun3-registration';

const isVerified = (form) => Boolean(form.verification.token) && form.verification.email === form.email.trim().toLowerCase();

// What the API receives: the form's state in the shape readRegistration expects.
const toPayload = (form, screenshot) => ({
  ...form,
  choices: form.committees
    .map((slug, i) => ({ committee: slug, portfolio: form.portfolios[i] || '' }))
    .filter((choice) => Boolean(choice.committee)),
  verifiedToken: form.verification.token,
  screenshot,
});

// Maps `portfolio-<choiceIndex>` validation keys back to the form slot index (0..2) in case a
// registrant left an earlier optional slot blank.
const remapPortfolioErrors = (found, committees) => {
  if (!found || typeof found !== 'object') return {};
  const slotMap = committees.map((slug, slot) => (slug ? slot : -1)).filter((slot) => slot !== -1);
  const mapped = {};
  for (const [key, value] of Object.entries(found)) {
    const match = /^portfolio-(\d+)$/.exec(key);
    if (match) {
      const slot = slotMap[Number(match[1])];
      mapped[slot !== undefined ? `portfolio-${slot}` : key] = value;
    } else {
      mapped[key] = value;
    }
  }
  return mapped;
};

// Which later preferences must be emptied: a committee on a different fee track from the first
// choice, or a committee without portfolios chosen again.
const droppedSlots = (committees) => {
  const first = getOpenCommittee(committees[0]);
  return committees.map((slug, i) => {
    const committee = getOpenCommittee(slug);
    if (!committee) return false;
    return (Boolean(first) && !canRankTogether(first, committee))
      || (Boolean(committee.noPortfolio) && committees.indexOf(slug) < i);
  });
};

// Whether anything can still be ranked after this first choice (nothing, after International Press).
const hasLaterChoices = (first) => !first || COMMITTEES.some((c) => (
  !c.comingSoon && canRankTogether(first, c) && !(c.noPortfolio && c.slug === first.slug)
));

// "DISEC: Disarmament and International Security Committee", or just the name when it is short.
const committeeOption = (c) => `${c.fullName === c.shortName ? c.shortName : `${c.shortName}: ${c.fullName}`}${c.comingSoon ? ' (coming soon)' : ''}`;

function Section({ id, eyebrow, title, first, children }) {
  return (
    <section id={id} className={`scroll-mt-28 ${first ? '' : 'mt-10 border-t border-ink/10 pt-8'}`}>
      <SectionHeading eyebrow={eyebrow} title={title} />
      {children}
    </section>
  );
}

// One committee preference: the committee, its portfolio, and any questions that committee asks.
function Preference({ index, form, errors, onCommittee, onPortfolio, onAnswer }) {
  const slug = form.committees[index];
  const committee = getOpenCommittee(slug);
  const first = getOpenCommittee(form.committees[0]);
  const required = index < MIN_PREFERENCES;
  // The first select carries the "committees" error key, so a missing first choice focuses it.
  const committeeId = index === 0 ? 'committees' : `committee-${index + 1}`;
  const portfolioId = `portfolio-${index}`;
  // Ask a committee's extra questions only once even if the registrant ranks it more than once.
  const isFirstForCommittee = Boolean(slug) && form.committees.indexOf(slug) === index;

  return (
    <div className="grid gap-5 border border-ink/10 bg-paper/40 p-4 sm:grid-cols-2 sm:p-5">
      <Field id={committeeId} label={`Committee preference ${index + 1}`} required={required} error={index === 0 ? errors.committees : undefined}>
        <select value={slug} onChange={(e) => onCommittee(index, e.target.value)}>
          <option value="">Select</option>
          {COMMITTEES.map((c) => (
            <option
              key={c.slug}
              value={c.slug}
              disabled={
                c.comingSoon
                || (index > 0 && Boolean(first) && !canRankTogether(first, c))
                || (Boolean(c.noPortfolio) && slug !== c.slug && form.committees.includes(c.slug))
              }
            >
              {committeeOption(c)}
            </option>
          ))}
        </select>
      </Field>
      {!committee?.noPortfolio && (
        <Field
          id={portfolioId}
          label={committee ? committee.portfolioHeading : 'Portfolio preference'}
          required={committee ? true : null}
          error={committee ? errors[portfolioId] : undefined}
        >
          <input
            type="text"
            maxLength={PORTFOLIO_MAX}
            placeholder={committee ? `A ${committee.portfolioNoun} from the matrix` : 'Pick a committee'}
            value={committee ? form.portfolios[index] || '' : ''}
            onChange={(e) => onPortfolio(index, e.target.value)}
            disabled={!committee}
          />
        </Field>
      )}
      {isFirstForCommittee && committee?.questions.map((q) => {
        const props = { value: form.answers[q.name] || '', onChange: (e) => onAnswer(q.name, e.target.value) };
        return (
          <Field key={q.name} id={q.name} label={q.label} required={q.required} help={q.help} error={errors[q.name]} className="sm:col-span-2">
            {q.type === 'select' ? (
              <select {...props}>
                <option value="">Select</option>
                {q.options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : q.type === 'textarea' ? (
              <textarea rows={3} maxLength={q.maxLength} placeholder={q.placeholder} {...props} />
            ) : (
              <input type={q.type} maxLength={q.maxLength} placeholder={q.placeholder} {...props} />
            )}
          </Field>
        );
      })}
    </div>
  );
}

// `firstChoice` is a committee slug to put first, from a committee page's register link.
export default function CommitteeRegistrationForm({ firstChoice }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registrationId, setRegistrationId] = useState('');
  const [screenshotSaved, setScreenshotSaved] = useState(true);
  const [screenshot, setScreenshot] = useState('');
  const [restored, setRestored] = useState(false);
  const successRef = useRef(null);

  // Bring back this tab's progress, e.g. after the page reloaded while paying.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        const base = emptyForm();
        const list = Array.isArray(saved.committees) ? saved.committees : [];
        const savedPortfolios = Array.isArray(saved.portfolios)
          ? base.portfolios.map((_, i) => (typeof saved.portfolios[i] === 'string' ? saved.portfolios[i] : ''))
          : base.committees.map((_, i) => (
              saved.portfolios && typeof saved.portfolios === 'object' && typeof list[i] === 'string' && typeof saved.portfolios[list[i]] === 'string'
                ? saved.portfolios[list[i]]
                : ''
            ));
        // A committee may have closed (or not opened) since this was saved, or saved choices may
        // no longer be allowed together.
        const openCommittees = base.committees.map((_, i) => (getOpenCommittee(list[i]) ? list[i] : ''));
        const dropped = droppedSlots(openCommittees);
        setForm({
          ...base,
          ...saved,
          committees: openCommittees.map((s, i) => (dropped[i] ? '' : s)),
          portfolios: savedPortfolios.map((p, i) => (dropped[i] ? '' : p)),
          verification: { ...base.verification, ...saved.verification },
          website: '',
        });
      }
    } catch {
      // Unreadable or blocked storage: start afresh.
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      if (registrationId) sessionStorage.removeItem(STORAGE_KEY);
      else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Storage full or blocked: the form still works, it just won't survive a reload.
    }
  }, [form, restored, registrationId]);

  // Arrives after hydration (the page is static), so only fill it in if nothing is chosen yet.
  useEffect(() => {
    if (!restored || !getOpenCommittee(firstChoice)) return;
    setForm((prev) => (prev.committees.some(Boolean) ? prev : { ...prev, committees: [firstChoice, ...prev.committees.slice(1)] }));
  }, [firstChoice, restored]);

  // The confirmation replaces a much taller form, so bring it into view.
  useEffect(() => {
    if (!registrationId) return;
    successRef.current.focus({ preventScroll: true });
    successRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [registrationId]);

  const clearError = (key) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  // On touch keyboards "Enter" should move on to the next field, not submit a half-filled form.
  const nextOnEnter = (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || !window.matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    const controls = [...e.currentTarget.querySelectorAll('input:not([tabindex="-1"]), select:not(:disabled), textarea')];
    controls[controls.indexOf(e.target) + 1]?.focus();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const setCommittee = (index, slug) => {
    setForm((prev) => {
      const committees = prev.committees.map((s, i) => (i === index ? slug : s));
      // A new first choice empties any later preference that cannot be ranked with it.
      const dropped = droppedSlots(committees);
      return {
        ...prev,
        committees: committees.map((s, i) => (dropped[i] ? '' : s)),
        portfolios: prev.portfolios.map((p, i) => (dropped[i] ? '' : p)),
      };
    });
    clearError('committees');
    clearError(`portfolio-${index}`);
  };

  const setPortfolio = (index, portfolio) => {
    setForm((prev) => ({ ...prev, portfolios: prev.portfolios.map((p, i) => (i === index ? portfolio : p)) }));
    clearError(`portfolio-${index}`);
  };

  const setAnswer = (name, value) => {
    setForm((prev) => ({ ...prev, answers: { ...prev.answers, [name]: value } }));
    clearError(name);
  };

  const setVerified = (token, email) => {
    setForm((prev) => ({ ...prev, email, verification: { email, token } }));
    clearError('email');
  };

  const changeScreenshot = (dataUrl) => {
    setScreenshot(dataUrl);
    clearError('screenshot');
  };

  const showErrors = (found) => {
    setErrors(found);
    // Focus whichever invalid field comes first on screen. Error keys are element ids.
    const [firstInvalid] = Object.keys(found)
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    firstInvalid?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    const payload = toPayload(form, screenshot);
    const found = remapPortfolioErrors(validateRegistration(readRegistration(payload)), form.committees);
    if (!found.email && !isVerified(form)) found.email = 'Please verify your email with the code we send you.';
    if (!found.committees && !form.committees[0]) found.committees = 'Please choose your first committee preference.';
    if (!screenshot) found.screenshot = 'Please upload the screenshot of your payment confirmation.';
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await fetch('/api/cmun3/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // A field the server rejected (an expired verification, say) is shown on that field.
        if (data.errors && typeof data.errors === 'object') setErrors(remapPortfolioErrors(data.errors, form.committees));
        if (res.status === 401) setForm((prev) => ({ ...prev, verification: { email: '', token: '' } }));
        throw new Error(data.error || 'Submission failed. Please try again.');
      }
      if (data.ok !== true || typeof data.registrationId !== 'string') {
        throw new Error(`We could not confirm your registration. Your payment is safe: please try again, or write to ${SUPPORT_EMAIL} with your payment screenshot.`);
      }
      setScreenshotSaved(data.screenshotSaved !== false);
      setRegistrationId(data.registrationId);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const activeChoices = form.committees
    .map((slug, i) => {
      const committee = getOpenCommittee(slug);
      return { committee, portfolio: committee?.noPortfolio ? '' : form.portfolios[i] || '' };
    })
    .filter((item) => Boolean(item.committee));
  const first = getOpenCommittee(form.committees[0]);
  const verified = isVerified(form);
  const fee = verified && first ? feeFor(form.email, first) : null;
  const card = 'border border-ink/15 bg-white shadow-sm';

  if (registrationId) {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className={`scroll-mt-28 p-8 text-center sm:p-12 ${card}`}>
        <CheckCircle size={44} aria-hidden="true" className="mx-auto text-primary" />
        <h2 className="mt-4 font-serif-display text-3xl font-bold text-ink">Registration received</h2>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink-700">
          Thank you, {form.name.trim().split(' ')[0]}. The Conventus team will verify your payment and contact you with your allotment.
        </p>
        {!screenshotSaved && (
          <p className="mx-auto mt-5 max-w-md border border-primary/30 bg-primary/5 px-4 py-3 text-left text-sm leading-relaxed text-ink">
            We could not store your payment screenshot. Please email it to{' '}
            <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Payment screenshot ${registrationId}`)}`} className="font-semibold text-primary underline underline-offset-4">{SUPPORT_EMAIL}</a>{' '}
            with your registration ID.
          </p>
        )}
        <dl className="mx-auto mt-8 max-w-md divide-y divide-ink/10 border-y border-ink/10 text-left text-sm">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-ink-700">Registration ID</dt>
            <dd className="font-bold tracking-wide">{registrationId}</dd>
          </div>
          {fee && (
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-ink-700">Fee</dt>
              <dd className="text-right">₹{fee.amount.toLocaleString('en-IN')}</dd>
            </div>
          )}
          {activeChoices.map(({ committee, portfolio }, i) => (
            <div key={`${committee.slug}-${i}`} className="flex justify-between gap-4 py-3">
              <dt className="text-ink-700">{PREFERENCE_LABELS[i]}</dt>
              <dd className="text-right">{committee.shortName}{portfolio && `, ${portfolio}`}</dd>
            </div>
          ))}
        </dl>
        <Link href={CMUN3_PATH} className="btn-ghost mt-8">Back to {CMUN3_NAME}</Link>
      </div>
    );
  }

  return (
    <form id="cmun3-form" onSubmit={submit} onKeyDown={nextOnEnter} noValidate className={`p-5 sm:p-10 ${card}`}>
      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={handleChange} />
      </div>

      <Section id="sec-details" eyebrow="Delegate details" title="Tell us about yourself" first>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="name" label="Full name" required error={errors.name} className="sm:col-span-2">
            <input type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" maxLength={LIMITS.name} placeholder="e.g., Ananya Sharma" value={form.name} onChange={handleChange} />
          </Field>
          <EmailVerification
            email={form.email}
            name={form.name}
            verifiedEmail={form.verification.email}
            onEmailChange={handleChange}
            onVerified={setVerified}
            error={errors.email}
          />
          <Field id="phone" label="WhatsApp number" required error={errors.phone}>
            <input type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" maxLength={LIMITS.phone} placeholder="10-digit mobile number" value={form.phone} onChange={handleChange} />
          </Field>
          <Field id="institution" label="Institute" required error={errors.institution}>
            <input type="text" autoComplete="organization" enterKeyHint="next" maxLength={LIMITS.institution} placeholder="e.g., NIET, Greater Noida" value={form.institution} onChange={handleChange} />
          </Field>
          <Field id="year" label="Year/Grade" required error={errors.year}>
            <input type="text" enterKeyHint="next" maxLength={LIMITS.year} placeholder="e.g., 2nd year / Grade 11" value={form.year} onChange={handleChange} />
          </Field>
          <Field id="course" label="Course/Stream" error={errors.course}>
            <input type="text" enterKeyHint="next" maxLength={LIMITS.course} placeholder="e.g., B.Tech CSE / Science" value={form.course} onChange={handleChange} />
          </Field>
          <Field id="city" label="City" required error={errors.city}>
            <input type="text" autoComplete="address-level2" autoCapitalize="words" enterKeyHint="next" maxLength={LIMITS.city} placeholder="e.g., Greater Noida" value={form.city} onChange={handleChange} />
          </Field>
          <Field id="state" label="State" required error={errors.state}>
            <input type="text" autoComplete="address-level1" autoCapitalize="words" enterKeyHint="next" maxLength={LIMITS.state} placeholder="e.g., Uttar Pradesh" value={form.state} onChange={handleChange} />
          </Field>
        </div>
      </Section>

      <Section id="sec-committees" eyebrow="Committee preferences" title="Committees and portfolios">
        {/* A new tab, so the form (and an uploaded screenshot) stays as it is. */}
        <Link href={MATRIX_PATH} target="_blank" rel="noopener" className="btn-ghost mb-5">
          View the portfolio matrix <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
        <p className="mb-4 text-xs text-ink-700">{SEPARATE_TRACK_NOTE}</p>
        <div className="space-y-4">
          {form.committees.slice(0, hasLaterChoices(first) ? PREFERENCE_COUNT : 1).map((_, i) => (
            <Preference key={i} index={i} form={form} errors={errors} onCommittee={setCommittee} onPortfolio={setPortfolio} onAnswer={setAnswer} />
          ))}
        </div>
      </Section>

      <Section id="sec-experience" eyebrow="Experience" title="Your MUN experience">
        <div className="grid gap-5">
          <Field id="experience" label="MUN experience" required error={errors.experience}>
            <input type="text" enterKeyHint="next" maxLength={LIMITS.experience} placeholder="e.g., 2 MUNs, or None" value={form.experience} onChange={handleChange} />
          </Field>
          <Field id="pastConferences" label="Past conferences and awards" error={errors.pastConferences}>
            <textarea rows={3} maxLength={LIMITS.pastConferences} placeholder="Conference, committee, portfolio and any award" value={form.pastConferences} onChange={handleChange} />
          </Field>
        </div>
      </Section>

      <Section id="sec-payment" eyebrow="Payment" title="Pay the registration fee">
        <PaymentSection
          fee={fee}
          locked={
            !verified && !first ? 'Verify your email and choose your first committee to see your fee.'
              : !verified ? 'Verify your email to see your fee.'
                : !first ? 'Choose your first committee to see your fee.' : ''
          }
          screenshot={screenshot}
          onScreenshot={changeScreenshot}
          paymentId={form.paymentId}
          onPaymentId={handleChange}
          errors={errors}
        />
      </Section>

      {submitError && (
        <p role="alert" className="mt-8 flex items-start gap-2 border border-primary/30 bg-primary/5 px-3 py-2.5 text-sm font-semibold text-primary">
          <AlertCircle size={16} aria-hidden="true" className="mt-0.5 flex-shrink-0" /> {submitError}
        </p>
      )}
      <button type="submit" data-submit disabled={submitting} className="btn-primary mt-8 w-full py-4 disabled:opacity-60">
        {submitting ? 'Submitting…' : <>Complete registration <ArrowRight size={16} aria-hidden="true" /></>}
      </button>
      <p className="mt-4 text-center text-xs text-ink-700">
        Need help? Write to{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-primary underline underline-offset-4">{SUPPORT_EMAIL}</a>
      </p>
    </form>
  );
}
