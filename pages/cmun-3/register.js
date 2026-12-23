// The one CMUN 3.0 registration page for every committee. `?committee=<slug>` (from a committee
// page's register button) puts that committee first.
import Head from 'next/head';
import { useRouter } from 'next/router';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ConventusChatbot from '@/components/ConventusChatBot';
import Cmun3Hero from '../../components/Cmun3Hero';
import CommitteeRegistrationForm from '../../components/CommitteeRegistrationForm';
import PhotoMarquee from '../../components/PhotoMarquee';
import { MOMENTS } from '../../components/cmun3Theme';
import {
  CMUN3_DATE, CMUN3_ELIGIBILITY, CMUN3_NAME, CMUN3_OPEN, CMUN3_VENUE, COMMITTEES, CONTACTS, SUPPORT_EMAIL,
} from '../../lib/cmun3-config';

const HERO_PHOTO = { src: '/images/mun2.0/gallery/day2-26.webp', position: '50% 45%' };

export default function CMUN3Register() {
  const router = useRouter();
  const firstChoice = router.isReady && typeof router.query.committee === 'string' ? router.query.committee : '';
  const facts = [
    { term: 'Committees', detail: COMMITTEES.map((c) => c.shortName).join(', '), wide: true },
    { term: CMUN3_VENUE ? 'Dates and venue' : 'Dates', detail: [CMUN3_DATE, CMUN3_VENUE].filter(Boolean).join(', ') || 'To be announced' },
    { term: 'Open to', detail: CMUN3_ELIGIBILITY },
  ];

  return (
    <>
      <Head>
        <title>{`Register | ${CMUN3_NAME} | Conventus MUN`}</title>
        <meta
          name="description"
          content={`Register for ${CMUN3_NAME}, ${CMUN3_DATE}: ${COMMITTEES.map((c) => c.shortName).join(', ')}. Open to ${CMUN3_ELIGIBILITY.toLowerCase()}.`}
        />
      </Head>

      <Header theme="red" />

      <main className="min-h-screen overflow-x-clip bg-paper pt-[81px] font-sans text-ink lg:pt-[88px]">
        <Cmun3Hero photo={HERO_PHOTO} eyebrow={CMUN3_OPEN ? 'Registrations open' : 'Registrations closed'} title={`${CMUN3_NAME} Registration`} titleClass="text-4xl sm:text-6xl">
          <dl className="mx-auto grid max-w-2xl gap-px border border-white/10 bg-white/10 text-left sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.term} className={`bg-ink/70 px-5 py-4 sm:py-5 ${fact.wide ? 'sm:col-span-2' : ''}`}>
                <dt className="eyebrow text-[10px] font-bold text-white/55">{fact.term}</dt>
                <dd className="mt-1 text-sm font-semibold">{fact.detail}</dd>
              </div>
            ))}
          </dl>
        </Cmun3Hero>

        <PhotoMarquee photos={MOMENTS} height="h-36 sm:h-48" seconds={60} className="bg-ink py-3" />

        <section id="register" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-12 sm:px-6 lg:py-20">
          {CMUN3_OPEN ? (
            <>
              <p className="mb-6 border border-ink/15 bg-white px-5 py-4 text-sm leading-relaxed shadow-sm sm:px-10">
                For team registrations, reach out to the Delegate Affairs team or mail us at{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-primary underline underline-offset-4">{SUPPORT_EMAIL}</a>.
              </p>
              <CommitteeRegistrationForm firstChoice={firstChoice} />
            </>
          ) : (
            <div className="border border-ink/15 bg-white p-8 text-center shadow-sm sm:p-12">
              <h2 className="font-serif-display text-3xl font-bold">Registrations are closed</h2>
              <p className="mt-3 leading-relaxed text-ink-700">
                Thank you for your interest. For questions, write to{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-primary underline underline-offset-4">{SUPPORT_EMAIL}</a>.
              </p>
            </div>
          )}

          <aside aria-labelledby="contact-title" className="mt-8 border border-ink/15 bg-white p-5 shadow-sm sm:p-10">
            <h2 id="contact-title" className="font-serif-display text-3xl font-bold">Get in touch</h2>
            <p className="mt-2 text-sm text-ink-700">Questions about {CMUN3_NAME}? Call us.</p>
            <ul className="mt-5 grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-3">
              {CONTACTS.map(({ name, phone }) => (
                <li key={name} className="bg-white p-4">
                  <p className="text-sm font-semibold">{name}</p>
                  <a href={`tel:${phone.replace(/\s/g, '')}`} className="inline-flex min-h-[44px] items-center font-semibold text-primary underline underline-offset-4">{phone}</a>
                </li>
              ))}
            </ul>
          </aside>
        </section>
      </main>

      {/* Hidden on phones: the floating button covers the form's fields. */}
      <div className="max-lg:hidden">
        <ConventusChatbot />
      </div>
      <Footer />
    </>
  );
}
