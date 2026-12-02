// CMUN 3.0 front page: the committees, how registration works, and photographs from last time.
// Registration for every committee is one form (pages/cmun-3/register.js).
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ConventusChatbot from '@/components/ConventusChatBot';
import Cmun3Hero from '../../components/Cmun3Hero';
import PhotoMarquee from '../../components/PhotoMarquee';
import { MOMENTS, PHOTOS } from '../../components/cmun3Theme';
import { Reveal } from '../../components/cmun3Motion';
import {
  CMUN3_DATE, CMUN3_ELIGIBILITY, CMUN3_NAME, CMUN3_OPEN, CMUN3_VENUE, COMMITTEES, FEES, MATRIX_PATH, PREFERENCE_COUNT, REGISTER_PATH,
  committeePath,
} from '../../lib/cmun3-config';

const HERO_PHOTO = { src: '/images/mun2.0/gallery/day2-27.webp', position: '50% 40%' };

const STEPS = [
  { title: 'Choose your committees', text: `Up to ${PREFERENCE_COUNT} committees in order of preference, with a portfolio from the matrix in each.` },
  { title: 'Verify your email', text: `We email you a code. NIET students use their NIET email for the ₹${FEES.niet.amount} fee.` },
  { title: 'Pay and upload', text: `Pay on Razorpay (₹${FEES.niet.amount} NIET, ₹${FEES.external.amount.toLocaleString('en-IN')} others) and upload the screenshot.` },
  { title: 'Get your allotment', text: 'The team verifies your payment and contacts you with your committee and portfolio.' },
];

// The second strip runs the same photographs in another order, a little slower.
const SECOND_ROW = [...MOMENTS.slice(6), ...MOMENTS.slice(0, 6)];

function SectionTitle({ eyebrow, title, light }) {
  return (
    <div className="mb-10 text-center">
      <p className={`eyebrow text-xs font-bold ${light ? 'text-white/60' : 'text-primary'}`}>{eyebrow}</p>
      <h2 className="mt-3 font-serif-display text-4xl font-semibold leading-tight sm:text-5xl">{title}</h2>
      <div className="mt-6 flex justify-center">
        <span className="double-rule" style={light ? { borderColor: '#ffffff' } : undefined} />
      </div>
    </div>
  );
}

export default function CMUN3Home() {
  const when = [CMUN3_DATE, CMUN3_VENUE].filter(Boolean).join(', ') || 'Date and venue to be announced';

  return (
    <>
      <Head>
        <title>{`${CMUN3_NAME} | Committees and Registration | Conventus MUN`}</title>
        <meta
          name="description"
          content={`Explore the committees and register for ${CMUN3_NAME}: ${COMMITTEES.map((c) => c.shortName).join(', ')}.`}
        />
      </Head>

      <Header theme="red" />

      <main className="min-h-screen overflow-x-clip bg-paper pt-[81px] font-sans text-ink lg:pt-[88px]">
        <Cmun3Hero photo={HERO_PHOTO} eyebrow="Conventus MUN presents" title={CMUN3_NAME} titleClass="whitespace-nowrap text-5xl sm:text-8xl">
          <p className="font-serif-display text-xl text-white/85 sm:text-2xl">{when}</p>
          <p className="mt-2 text-sm text-white/70">Open to {CMUN3_ELIGIBILITY.toLowerCase()}</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            {CMUN3_OPEN && <Link href={REGISTER_PATH} className="btn-primary">Register now</Link>}
            <a href="#committees" className="btn-ghost-light">View committees</a>
          </div>
        </Cmun3Hero>

        <section id="committees" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16 sm:px-6 lg:py-24">
          <SectionTitle eyebrow="Committees" title="Choose your committee" />
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {COMMITTEES.map((committee, i) => (
              <li key={committee.slug}>
                <Reveal delay={(i % 3) * 100} className="h-full" innerClassName="h-full">
                  <Link href={committeePath(committee)} className="group flex h-full flex-col border border-ink/15 bg-white transition-shadow hover:shadow-lg">
                    <span className="relative block aspect-[16/10] overflow-hidden bg-ink">
                      <Image
                        src={PHOTOS[committee.slug].cover.src}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                        style={{ objectPosition: PHOTOS[committee.slug].cover.position }}
                      />
                      {committee.comingSoon && (
                        <span className="absolute left-3 top-3 bg-ink/85 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Coming soon</span>
                      )}
                    </span>
                    <span className="flex flex-1 flex-col p-6">
                      {committee.fullName !== committee.shortName && (
                        <span className="mb-2 eyebrow text-[11px] font-bold text-primary">{committee.shortName}</span>
                      )}
                      <span className="font-serif-display text-2xl font-semibold leading-snug">{committee.fullName}</span>
                      <span className="mt-3 text-sm leading-relaxed text-ink-700">{committee.heroLine}</span>
                      <span className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-primary">
                        Explore <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-y border-ink/10 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:py-24">
            <SectionTitle eyebrow="Registration" title="How registration works" />
            <ol className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="bg-white p-6 lg:p-7">
                  <Reveal delay={i * 100}>
                    <span className="font-serif-display text-4xl font-semibold text-primary">{i + 1}</span>
                    <h3 className="mt-3 font-serif-display text-xl font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-700">{step.text}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              {CMUN3_OPEN && <Link href={REGISTER_PATH} className="btn-primary">Register for {CMUN3_NAME} <ArrowRight size={16} aria-hidden="true" /></Link>}
              <Link href={MATRIX_PATH} className="btn-ghost">View the portfolio matrix</Link>
            </div>
          </div>
        </section>

        <section className="py-16 lg:py-24">
          <div className="px-5 sm:px-6">
            <SectionTitle eyebrow="CMUN 2025" title="Moments from last time" />
          </div>
          <div className="space-y-3">
            <PhotoMarquee photos={MOMENTS} seconds={70} />
            <PhotoMarquee photos={SECOND_ROW} seconds={90} />
          </div>
        </section>
      </main>

      <ConventusChatbot />
      <Footer />
    </>
  );
}
