// The CMUN 3.0 portfolio matrix: every committee's portfolios and whether each is still free.
// Read from the team's Google Sheet on the server (lib/cmun3-matrix.js) and refreshed every few
// minutes, so the team keeps editing the Sheet and registrants never see it.
import { useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ConventusChatbot from '@/components/ConventusChatBot';
import Cmun3Hero from '../../components/Cmun3Hero';
import { inputClass } from '../../components/cmun3Fields';
import { fetchMatrix } from '../../lib/cmun3-matrix';
import { CMUN3_NAME, CMUN3_OPEN, REGISTER_PATH, SUPPORT_EMAIL, getCommittee } from '../../lib/cmun3-config';

// How often the page re-reads the Sheet, in seconds.
const REFRESH_SECONDS = 300;

const HERO_PHOTO = { src: '/images/mun2.0/gallery/day1-26.webp', position: '50% 45%' };

const STATUS = {
  available: { label: 'Available', badge: '' },
  'on-hold': { label: 'On hold', badge: 'bg-accent/20 text-ink' },
  allotted: { label: 'Allotted', badge: 'bg-ink/10 text-ink-700' },
};

function Item({ item }) {
  const { label, badge } = STATUS[item.status];
  const taken = item.status === 'allotted';
  return (
    <li className={`flex min-h-[52px] items-center justify-between gap-3 bg-white px-4 py-2.5 ${taken ? 'text-ink-500' : ''}`}>
      <span className="min-w-0">
        <span className={`block leading-snug ${taken ? 'line-through' : ''}`}>{item.name}</span>
        {item.party && <span className="block text-xs text-ink-700">{item.party}</span>}
      </span>
      {badge && <span className={`flex-shrink-0 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${badge}`}>{label}</span>}
    </li>
  );
}

function CommitteeMatrix({ entry, query }) {
  const committee = getCommittee(entry.slug);
  const matches = (item) => !query || `${item.name} ${item.party}`.toLowerCase().includes(query);
  const groups = entry.groups.map((g) => ({ ...g, items: g.items.filter(matches) })).filter((g) => g.items.length);
  const all = entry.groups.flatMap((g) => g.items);
  const free = all.filter((i) => i.status === 'available').length;
  if (query && !groups.length) return null;

  return (
    <section id={entry.slug} className="scroll-mt-28 border-t border-ink/10 py-12 first:border-t-0 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <p className="eyebrow text-xs font-bold text-primary">
            {committee.shortName}{committee.comingSoon ? ' · Registration opens soon' : ''}
          </p>
          <h2 className="mt-2 font-serif-display text-3xl font-semibold leading-tight sm:text-4xl">{committee.fullName}</h2>
          {entry.agenda && <p className="mt-2 text-ink-700">{entry.agenda}</p>}
        </div>
        <p className="text-sm text-ink-700">
          <span className="font-semibold text-ink">{free}</span> of {all.length} available
        </p>
      </div>
      {groups.map((group) => (
        <div key={group.name || 'main'} className="mt-6">
          {group.name && <h3 className="eyebrow mb-3 text-xs font-bold text-ink-700">{group.name}</h3>}
          <ul className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => <Item key={`${item.name}-${item.party}`} item={item} />)}
          </ul>
        </div>
      ))}
    </section>
  );
}

export default function MatrixPage({ matrix, updatedAt }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const shown = useMemo(
    () => matrix.filter((entry) => entry.groups.some((g) => g.items.some((i) => !query || `${i.name} ${i.party}`.toLowerCase().includes(query)))),
    [matrix, query],
  );

  return (
    <>
      <Head>
        <title>{`Portfolio Matrix | ${CMUN3_NAME} | Conventus MUN`}</title>
        <meta name="description" content={`Every ${CMUN3_NAME} portfolio, committee by committee, and which are still available.`} />
      </Head>

      <Header theme="red" />

      <main className="min-h-screen overflow-x-clip bg-paper pt-[81px] font-sans text-ink lg:pt-[88px]">
        <Cmun3Hero photo={HERO_PHOTO} eyebrow={CMUN3_NAME} title="Portfolio Matrix" titleClass="text-4xl sm:text-6xl">
          <p className="mx-auto max-w-xl text-lg leading-relaxed text-white/80">
            Pick your portfolio preferences from the ones still available.
          </p>
          {CMUN3_OPEN && (
            <div className="mt-8 flex justify-center">
              <Link href={REGISTER_PATH} className="btn-primary">Register <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          )}
        </Cmun3Hero>

        {/* Committee links and search stay at hand while scrolling long lists (pinned from md up;
            on phones it would cover too much of the list). */}
        <div className="z-30 border-b border-ink/10 bg-paper md:sticky md:top-[81px] lg:top-[88px]">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-3 sm:px-6 md:flex-row md:items-center md:justify-between">
            <nav aria-label="Committees" className="-mx-1 flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {matrix.map((entry) => (
                <a key={entry.slug} href={`#${entry.slug}`} className="flex-shrink-0 px-3 py-2 text-sm font-semibold text-ink-700 hover:text-primary">
                  {getCommittee(entry.slug).shortName}
                </a>
              ))}
            </nav>
            <label className="relative block md:w-72">
              <span className="sr-only">Search portfolios</span>
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search portfolios" className={`${inputClass(false)} pl-9`} />
            </label>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-6">
          {matrix.length === 0 ? (
            <p className="py-16 text-center text-ink-700">
              The matrix could not be loaded just now. Please try again in a few minutes, or write to{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-primary underline underline-offset-4">{SUPPORT_EMAIL}</a>.
            </p>
          ) : shown.length === 0 ? (
            <p className="py-16 text-center text-ink-700">No portfolio matches &ldquo;{search.trim()}&rdquo;.</p>
          ) : (
            shown.map((entry) => <CommitteeMatrix key={entry.slug} entry={entry} query={query} />)
          )}
          {updatedAt && <p className="border-t border-ink/10 pt-6 text-center text-xs text-ink-700">Updated {updatedAt} IST</p>}
        </div>
      </main>

      {/* Hidden on phones: the floating button covers the lists. */}
      <div className="max-lg:hidden">
        <ConventusChatbot />
      </div>
      <Footer />
    </>
  );
}

export async function getStaticProps() {
  try {
    const matrix = await fetchMatrix();
    const updatedAt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
    return { props: { matrix, updatedAt }, revalidate: REFRESH_SECONDS };
  } catch (err) {
    console.error('CMUN 3.0 matrix could not be read:', err.message);
    // When refreshing a live page, throwing keeps the last good copy online. A build or the dev
    // server has no earlier copy, so show the "could not be loaded" message and retry soon.
    if (process.env.NEXT_PHASE !== 'phase-production-build' && process.env.NODE_ENV === 'production') throw err;
    return { props: { matrix: [], updatedAt: null }, revalidate: 60 };
  }
}
