// A committee's own page: how it runs and what it offers. Registration for every committee is on
// one page (pages/cmun-3/register.js); this page links there with the committee ranked first.
import { useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ConventusChatbot from '@/components/ConventusChatBot';
import Cmun3Hero from '../../components/Cmun3Hero';
import { ParallaxImage, Reveal } from '../../components/cmun3Motion';
import { CONVENTUS_VARS, PHOTOS } from '../../components/cmun3Theme';
import {
  CMUN3_DATE, CMUN3_NAME, CMUN3_OPEN, CMUN3_PATH, CMUN3_VENUE, COMMITTEES, MATRIX_PATH, REGISTER_PATH, SUPPORT_EMAIL,
  committeePath, getCommittee, registerPath,
} from '../../lib/cmun3-config';

const display = '[font-family:var(--c-display)]';

export default function CommitteePage({ slug }) {
  const committee = getCommittee(slug);
  const photos = PHOTOS[slug];

  // On phones the committee tabs are one swipeable row: bring the current one into view.
  const tabs = useRef(null);
  useEffect(() => {
    const row = tabs.current;
    const current = row.querySelector('[aria-current=page]');
    row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
  }, [slug]);

  const when = CMUN3_DATE || CMUN3_VENUE
    ? [CMUN3_DATE, CMUN3_VENUE].filter(Boolean).join(', ')
    : 'Date and venue to be announced.';

  return (
    <>
      <Head>
        <title>{`${committee.shortName} Registration | ${CMUN3_NAME} | Conventus MUN`}</title>
        <meta name="description" content={`Register for ${committee.fullName} at ${CMUN3_NAME}. ${committee.summary}`} />
      </Head>

      <Header theme="red" />

      <main
        style={CONVENTUS_VARS}
        className="min-h-screen overflow-x-clip bg-[var(--c-bg)] pt-[81px] font-sans text-[color:var(--c-ink)] lg:pt-[88px]"
      >
        {/* Keyed so the entrance replays when moving between committees. */}
        <Cmun3Hero
          key={slug}
          photo={photos.cover}
          eyebrow={committee.fullName === committee.shortName ? `${CMUN3_NAME} committee` : `${CMUN3_NAME} · ${committee.shortName}`}
          title={committee.fullName}
          titleClass="text-4xl sm:text-6xl"
        >
          <p className="mx-auto max-w-xl text-lg leading-relaxed text-white/80">{committee.heroLine}</p>
          <div className="mt-10 flex justify-center">
            {committee.comingSoon ? (
              <p className="border border-white/40 px-7 py-3 text-sm font-semibold uppercase tracking-wider text-white/85">Registration opens soon</p>
            ) : CMUN3_OPEN && (
              <Link href={registerPath(committee)} className="btn-primary">Register for {committee.shortName}</Link>
            )}
          </div>
        </Cmun3Hero>

        <nav aria-label={`${CMUN3_NAME} committees`} className="border-b border-[color:var(--c-line)] lg:px-4">
          <ul ref={tabs} className="relative mx-auto flex max-w-5xl gap-x-6 overflow-x-auto px-5 [scrollbar-width:none] sm:gap-x-10 lg:justify-center lg:px-0 [&::-webkit-scrollbar]:hidden">
            {[{ slug: '', shortName: 'All committees' }, ...COMMITTEES].map((c) => {
              const current = c.slug === slug;
              return (
                <li key={c.shortName} className="flex-shrink-0 whitespace-nowrap">
                  <Link
                    href={c.slug ? committeePath(c) : CMUN3_PATH}
                    aria-current={current ? 'page' : undefined}
                    className={`block border-b-2 py-4 text-sm ${
                      current ? 'border-[color:var(--c-accent)]' : 'border-transparent text-[color:var(--c-muted)] hover:text-[color:var(--c-ink)]'
                    }`}
                  >
                    {c.shortName}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <section key={`about-${slug}`} className="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-10 px-6 py-14 lg:grid-cols-2 lg:gap-y-12 lg:py-24">
          <div>
            <Reveal>
              <h2 className={`${display} text-4xl leading-tight sm:text-5xl font-semibold`}>How it works</h2>
            </Reveal>
            <Reveal delay={120}>
              <p className="mt-6 text-xl leading-relaxed">{committee.summary}</p>
            </Reveal>
            <ul className="mt-8 lg:mt-10">
              {committee.howItWorks.map((point, i) => (
                <li key={point} className="group relative">
                  <Reveal variant="draw" delay={i * 150}>
                    <span aria-hidden="true" className="block h-px bg-[var(--c-line)]" />
                  </Reveal>
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-[var(--c-accent)] transition-transform duration-300 group-hover:scale-y-100 motion-reduce:transition-none" />
                  <Reveal variant="slide" delay={i * 150 + 100}>
                    <p className="py-5 text-lg leading-relaxed text-[color:var(--c-muted)] transition-[padding,color] duration-300 motion-reduce:transition-none [@media(hover:hover)]:group-hover:pl-5 [@media(hover:hover)]:group-hover:text-[color:var(--c-ink)]">
                      {point}
                    </p>
                  </Reveal>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-[color:var(--c-muted)]">{when}</p>
            {committee.matrixTab && (
              <Link href={`${MATRIX_PATH}#${committee.slug}`} className="btn-ghost mt-6">
                {committee.shortName} portfolios <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>

          {photos.strip ? (
            <Reveal variant="wipe">
              <ParallaxImage photo={photos.strip[0]} sizes="(max-width: 1024px) 100vw, 560px" className="aspect-square max-h-[640px] w-full lg:aspect-[4/5]" />
            </Reveal>
          ) : (
            // No photographs for the auction: show the tables instead, in team colours.
            <ul className="max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4">
              {committee.portfolios.map((team, i) => (
                <li key={team}>
                  <Reveal variant="slide" delay={i * 70} className="h-full" innerClassName="h-full">
                    <div className="group relative flex h-full items-center gap-4 border-b border-[color:var(--c-line)] py-3 lg:py-3.5">
                      <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1.5 transition-[width] duration-300 group-hover:w-4 motion-reduce:transition-none" style={{ background: committee.swatches?.[team] }} />
                      <span className={`pl-4 text-sm uppercase leading-tight tracking-wide transition-transform duration-300 motion-reduce:transition-none lg:pl-6 lg:text-xl [@media(hover:hover)]:group-hover:translate-x-3 ${display}`}>{team}</span>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="register" className="mx-auto max-w-6xl scroll-mt-[72px] px-6 pb-14 lg:scroll-mt-24 lg:pb-24">
          {CMUN3_OPEN && committee.comingSoon ? (
            <div className="border-y border-[color:var(--c-line)] py-12 lg:py-16">
              <Reveal>
                <h2 className={`${display} text-4xl leading-tight sm:text-5xl font-semibold`}>Registration opens soon</h2>
                <p className="mt-5 max-w-xl text-lg leading-relaxed">
                  {committee.shortName} is not open for registration yet. Registration for the other committees is{' '}
                  <Link href={REGISTER_PATH} className="underline underline-offset-4">open now</Link>.
                </p>
              </Reveal>
            </div>
          ) : CMUN3_OPEN ? (
            <div className="grid items-end gap-8 border-y border-[color:var(--c-line)] py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16 lg:py-16">
              <Reveal>
                <h2 className={`${display} text-4xl leading-tight sm:text-5xl font-semibold`}>Register for {CMUN3_NAME}</h2>
              </Reveal>
              <Reveal delay={120}>
                <Link href={registerPath(committee)} className="btn-primary px-8 py-4">
                  Register for {committee.shortName} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Reveal>
            </div>
          ) : (
            <div className="border-y border-[color:var(--c-line)] py-14">
              <h2 className={`${display} mb-3 text-3xl font-semibold`}>Registrations are closed</h2>
              <p className="leading-relaxed">
                Thank you for your interest. For questions, write to{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-4">{SUPPORT_EMAIL}</a>.
              </p>
            </div>
          )}
        </section>

        {photos.strip && (
          <figure key={`band-${slug}`}>
            <ParallaxImage photo={photos.strip[1]} sizes="100vw" className="h-[46dvh] min-h-[280px]" />
            <figcaption className={`px-6 py-4 text-center text-sm text-[color:var(--c-muted)] ${display}`}>From CMUN 2025</figcaption>
          </figure>
        )}

        {photos.credit && (
          <p className="px-5 pb-6 text-center text-xs text-[color:var(--c-muted)]">
            <a href={photos.credit.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{photos.credit.text}</a>
          </p>
        )}
      </main>

      <ConventusChatbot />
      <Footer />
    </>
  );
}

export function getStaticPaths() {
  return {
    paths: COMMITTEES.map((c) => ({ params: { committee: c.slug } })),
    fallback: false,
  };
}

export function getStaticProps({ params }) {
  return { props: { slug: params.committee } };
}
