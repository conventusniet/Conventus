// The CMUN 3.0 portfolio matrix: the team's Google Sheet itself, embedded read-only, so whatever
// the Secretariat marks there (text or cell colours) shows here as it changes. The Sheet must stay
// shared as "Anyone with the link: Viewer". Its ID is the CMUN3_MATRIX_SHEET_ID environment
// variable, kept out of this public repository.
import Head from 'next/head';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ConventusChatbot from '@/components/ConventusChatBot';
import Cmun3Hero from '../../components/Cmun3Hero';
import { CMUN3_NAME, CMUN3_OPEN, REGISTER_PATH, SUPPORT_EMAIL } from '../../lib/cmun3-config';

const HERO_PHOTO = { src: '/images/mun2.0/gallery/day1-26.webp', position: '50% 45%' };

export default function MatrixPage({ embedUrl, openUrl }) {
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
            Pick your portfolio preferences from the ones still available. Each committee has its own tab.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            {CMUN3_OPEN && <Link href={REGISTER_PATH} className="btn-primary">Register <ArrowRight size={16} aria-hidden="true" /></Link>}
            {openUrl && (
              <a href={openUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost-light">
                Open in Google Sheets <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
          </div>
        </Cmun3Hero>

        <section className="mx-auto max-w-6xl px-3 py-8 sm:px-6 lg:py-12">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={`${CMUN3_NAME} portfolio matrix`}
              className="block h-[75vh] min-h-[520px] w-full border border-ink/15 bg-white"
            />
          ) : (
            <p className="py-16 text-center text-ink-700">
              The matrix is not available just now. Please try again later, or write to{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-primary underline underline-offset-4">{SUPPORT_EMAIL}</a>.
            </p>
          )}
        </section>
      </main>

      {/* Hidden on phones: the floating button covers the Sheet. */}
      <div className="max-lg:hidden">
        <ConventusChatbot />
      </div>
      <Footer />
    </>
  );
}

export function getStaticProps() {
  const id = process.env.CMUN3_MATRIX_SHEET_ID || '';
  if (!/^[\w-]{20,}$/.test(id)) {
    console.error('CMUN3_MATRIX_SHEET_ID is not set; the matrix page shows a notice instead.');
    return { props: { embedUrl: null, openUrl: null } };
  }
  const sheet = `https://docs.google.com/spreadsheets/d/${id}`;
  return {
    props: {
      // htmlview: Google's read-only web view, with a button per tab and the cells' colours.
      embedUrl: `${sheet}/htmlview?widget=true&headers=false`,
      openUrl: `${sheet}/edit?usp=sharing`,
    },
  };
}
