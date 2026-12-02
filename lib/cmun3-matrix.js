// Reads the CMUN 3.0 portfolio matrix from the team's Google Sheet (its ID is the
// CMUN3_MATRIX_SHEET_ID environment variable), one tab per committee. Server only: used by
// getStaticProps on pages/cmun-3/matrix.js, so registrants never get the Sheet's link.
//
// Each tab has a title row, an agenda row, then a header row with "Portfolio" (plus "Status", and
// "Party" for AIPPM). A label row followed by another header row starts a group, like UNHRC's
// "OBSERVERS". The Status column is read as text: "Allotted" or "On hold" (colour alone is not).
import { COMMITTEES } from './cmun3-config';

const csvUrl = (sheetId, gid) => `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;

// A small RFC 4180 parser: quoted fields, doubled quotes, and newlines inside quotes.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field); field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else {
      field += ch;
    }
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// "Allotted" and "On hold" in any case; an unknown word counts as on hold, so a portfolio is
// never shown as free by mistake. Blank or "Available" is available.
export function statusOf(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s.startsWith('avail')) return 'available';
  if (s.includes('allot')) return 'allotted';
  return 'on-hold';
}

// Returns { agenda, groups: [{ name, items: [{ name, party, status }] }] }.
export function parseTab(rows) {
  const clean = rows.map((r) => r.map((c) => c.trim()));
  const isHeader = (r) => Boolean(r) && r.includes('Portfolio');
  const firstHeader = clean.findIndex(isHeader);
  if (firstHeader === -1) throw new Error('no "Portfolio" header row');

  // The agenda sits between the title and the header, e.g. "( Agenda to be revealed soon )".
  const agenda = clean.slice(1, firstHeader).map((r) => r.find(Boolean) || '').find(Boolean) || '';

  const groups = [];
  let cols = null;
  let current = null;
  for (let i = firstHeader; i < clean.length; i++) {
    const r = clean[i];
    if (isHeader(r)) {
      cols = { portfolio: r.indexOf('Portfolio'), status: r.indexOf('Status'), party: r.indexOf('Party') };
      if (!current) { current = { name: '', items: [] }; groups.push(current); }
      continue;
    }
    const name = r[cols.portfolio] || '';
    if (!name) continue;
    if (isHeader(clean[i + 1])) {
      current = { name, items: [] };
      groups.push(current);
      continue;
    }
    current.items.push({
      name,
      party: cols.party >= 0 ? r[cols.party] || '' : '',
      status: statusOf(cols.status >= 0 ? r[cols.status] : ''),
    });
  }
  return {
    agenda: agenda.replace(/^\(\s*/, '').replace(/\s*\)$/, ''),
    groups: groups.filter((g) => g.items.length),
  };
}

// Every committee's matrix, in COMMITTEES order. Throws if any tab can't be read, so the caller
// can keep showing the last good copy rather than a partial one.
export async function fetchMatrix() {
  const sheetId = process.env.CMUN3_MATRIX_SHEET_ID;
  if (!sheetId || !/^[\w-]{20,}$/.test(sheetId)) throw new Error('CMUN3_MATRIX_SHEET_ID is not set');
  return Promise.all(
    COMMITTEES.filter((c) => c.matrixTab).map(async (committee) => {
      const res = await fetch(csvUrl(sheetId, committee.matrixTab), { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`${committee.code} tab: HTTP ${res.status}`);
      // A Sheet that is no longer shared answers with a Google sign-in page instead of CSV.
      if (!(res.headers.get('content-type') || '').includes('text/csv')) {
        throw new Error(`${committee.code} tab: not CSV (is the Sheet still viewable by anyone with the link?)`);
      }
      return { slug: committee.slug, ...parseTab(parseCsv(await res.text())) };
    }),
  );
}
