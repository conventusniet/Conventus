# CMUN 3.0 Registration: Setup

Registration for every committee is on **one page, `/cmun-3/register`** (linked from the **CMUN 3.0** menu, the front page `/cmun-3`, and the register button on each committee page). CMUN 3.0 runs on 20th–21st February 2027. A registrant lists up to three committee preferences (a committee may be selected more than once with different portfolio preferences) and types one portfolio preference in each from the portfolio matrix, as on the CMUN Connect form. The committee pages under `/cmun-3/` (`disec`, `unhrc`, `uncsw`, `aippm`, `international-press`, `ipl`) describe each committee; their register buttons open `/cmun-3/register?committee=<slug>`, which puts that committee first.

Each registrant **verifies their email with a 6-digit code** (sent by Brevo from noreply@conventusmun.com, as CMUN Connect did), **pays on a Razorpay payment page**, and **uploads a screenshot of the payment confirmation**. On submit, `pages/api/cmun3/register.js` checks the verified email, works out the fee, and forwards everything to a **Google Apps Script web app**. The script saves the screenshot to a **private Google Drive folder** and appends one row to the `Registrations` tab of a **Google Sheet**. The site stores nothing itself. Payments are checked by hand against the screenshots; there is no Razorpay API integration.

**Until the steps below are done, the form loads but sending a code or submitting fails with "… is not configured yet."**

## Fees

For the delegate committees the fee follows the registrant's **verified** email. International Press is flat:

| Email | Fee | Razorpay page |
|---|---|---|
| verified `@niet.co.in` | ₹799 | https://axisbpayments.razorpay.com/pl_U6HZbOj5TmFQw0/view (short link rzp.io/rzp/m1ZpXPX) |
| any other address (other colleges, school students) | ₹1199 | https://axisbpayments.razorpay.com/pl_U6HdvhI3uwicNi/view (short link rzp.io/rzp/qCXmezpk) |
| **International Press, any address** | ₹799 | the same page as the NIET fee |

International Press is a **separate track**: it cannot be ranked with delegate committees (the form and the API both refuse), so every press applicant pays ₹799 and nobody can use it to get a cheaper delegate seat. Its payments arrive on the same Razorpay page as NIET ones, so tell them apart by `Fee Category` (`press`) in the Sheet.

The site links straight to the payment pages, not the rzp.io short links: the short-link service has refused some visitors with "403 Forbidden".

The form shows the fee and the matching "Pay" button only after the email is verified and a first choice is made. The Sheet records the fee the site asked for in `Fee (INR)` and `Fee Category`, so compare that with the amount on the screenshot. Fees and links are `FEES` in `lib/cmun3-config.js`.

The site deliberately shows each person only their own amount: no "NIET" or "outside NIET" labels and no list of fees, and the chatbot does not quote amounts. The table above is for the team.

IPL Auction is open and priced like the other delegate committees (₹799 or ₹1199 by verified email). To hold a committee back, add `comingSoon: true` to it in `lib/cmun3-config.js`: it is then listed but cannot be chosen, and its page says registration opens soon.

## What the form asks

| Field | Required |
|---|---|
| Full name, WhatsApp number | yes |
| Email, verified with a 6-digit code | yes |
| Institute, Year/Grade, city, state | yes |
| Course/Stream | optional |
| Committee preferences 1 to 3, chosen from a dropdown (same committee may be chosen more than once) | first preference yes; second and third optional |
| One portfolio in each chosen committee, typed in from the portfolio matrix (none for International Press) | yes, for every committee chosen that has portfolios |
| MUN experience, typed in | yes |
| Past conferences and awards | optional |
| Screenshot of the Razorpay payment confirmation (PNG, JPG or WebP; re-encoded as JPEG in the browser) | yes |
| Razorpay payment ID (`pay_…`) | optional |

The form keeps the registrant's progress in that browser tab while they pay (not the screenshot), so a reload on returning from Razorpay doesn't lose it.

A committee's extra questions appear only when it is one of the registrant's choices:

| Committee | Portfolio is | Extra questions |
|---|---|---|
| DISEC, UNHRC, UNCSW | a country | none |
| AIPPM | a political leader | none |
| International Press | not asked (the Sheet's `Portfolio` cell reads `N/A`); it can be chosen only once, so it is the only preference | press role (required); work sample link and equipment (optional) |
| IPL Auction | a franchise, one delegate each | how closely they follow the IPL (required); squad strategy (optional) |

**One registration per person's inbox.** Matching ignores capitals and a `+tag`, and for Gmail the dots too, so `name+2@niet.co.in` and `n.ame@gmail.com` count as `name@niet.co.in` and `name@gmail.com`. The check runs twice: right after the email code is verified (so a registered person is stopped before paying again), and again inside the script's lock when the registration is saved (the check that actually guarantees it). Someone who uses two genuinely different email addresses can still register twice; the team would spot that by name or WhatsApp number.

## 1. Create the Sheet and the script

> **Adding International Press to a script that is already deployed:** paste the script below over it and deploy a new version (step 2) **before** the website change goes live. The older script refuses `IP` registrations, after the applicant has already paid. The new script still accepts everything the older site sends.

> **Already pasted an earlier version of this script** (one tab per committee, IDs like `C3-DISEC-001`)? Replace all of it with the one below and deploy a new version (step 2). Existing tabs and rows can stay: pasting a new script changes no data, and it writes only to `Registrations`.

1. Create a new, empty Google Sheet (for example "CMUN 3.0 Registrations"). Set **File → Settings → Time zone** to India.
2. In the Sheet: **Extensions → Apps Script**. Delete the boilerplate and paste:

```javascript
// CMUN 3.0: saves the payment screenshot to Drive and appends one row per registration to the
// "Registrations" tab. Each registration lists 1 to 3 committees, with one portfolio in each.
var TAB = 'Registrations';
var COMMITTEES = ['DISEC', 'UNHRC', 'UNCSW', 'AIPPM', 'IP', 'IPL'];
var FEE_CATEGORIES = ['niet', 'external', 'press'];
var MAX_CHOICES = 3;
var MAX_BODY = 4500000; // the website caps screenshots at 3.5 million characters
var FOLDER_NAME = 'CMUN 3.0 Payment Screenshots';
var BASE_HEADERS = ['Submitted At', 'Reg ID', 'Name', 'Email', 'WhatsApp', 'School / College',
  'Class / Year', 'Course / Stream', 'City', 'State', 'MUN Experience', 'Past Conferences',
  'Committee 1', 'Portfolio 1', 'Committee 2', 'Portfolio 2', 'Committee 3', 'Portfolio 3',
  'Fee Category', 'Fee (INR)', 'Payment ID', 'Payment Screenshot', 'Payment Status'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    if (!e || !e.postData || e.postData.contents.length > MAX_BODY) {
      return json_({ error: 'invalid request' });
    }
    var body = JSON.parse(e.postData.contents);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json_({ error: 'invalid request' });
    }
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('WEBHOOK_SECRET');
    if (!secret || secret.length < 32 || body.secret !== secret) {
      return json_({ error: 'unauthorized' });
    }
    // Read-only: shows which committees and fees the deployed version accepts.
    if (body.action === 'version') return json_({ ok: true, committees: COMMITTEES, feeCategories: FEE_CATEGORIES });
    if (body.action === 'check') return check_(body, props);
    if (body.action !== 'register') return json_({ error: 'unknown action' });
    if (!valid_(body)) return json_({ error: 'invalid registration' });
    // One writer at a time, so the duplicate check and ID reservation can't race.
    if (!lock.tryLock(20000)) return json_({ error: 'busy' });
    locked = true;
    return register_(body, props);
  } catch (err) {
    return json_({ error: 'save failed' });
  } finally {
    if (locked) lock.releaseLock();
  }
}

function register_(b, props) {
  // Web apps have no active spreadsheet. Set SHEET_ID in Script Properties.
  var sheetId = props.getProperty('SHEET_ID');
  if (!sheetId) return json_({ error: 'not configured' });
  var ss = SpreadsheetApp.openById(sheetId);
  var sheet = ss.getSheetByName(TAB) || ss.insertSheet(TAB);

  var email = b.email.trim().toLowerCase();
  if (registeredId_(sheet, emailKey_(email))) return json_({ error: 'duplicate' });

  var n = Number(props.getProperty('nextId') || 1);
  if (!isFinite(n) || n < 1 || Math.floor(n) !== n) return json_({ error: 'invalid counter' });
  var regId = 'C3-' + pad_(n);

  // Reserve before writing. Failed writes can leave gaps, but can't reuse an ID.
  props.setProperty('nextId', String(n + 1));

  // A full or unreachable Drive must not lose a paid registration: keep the row and flag it.
  var screenshotCell;
  var screenshotSaved = false;
  try {
    screenshotCell = saveScreenshot_(b.screenshot, regId + ' ' + b.name, props);
    screenshotSaved = true;
  } catch (err) {
    screenshotCell = 'UPLOAD FAILED, ask them to email it: ' + String(err).slice(0, 200);
  }

  var record = {
    'Submitted At': new Date(),
    'Reg ID': regId,
    'Name': text_(b.name),
    'Email': text_(email),
    'WhatsApp': "'" + b.phone,
    'School / College': text_(b.institution),
    'Class / Year': text_(b.year),
    'Course / Stream': text_(b.course),
    'City': text_(b.city),
    'State': text_(b.state),
    'MUN Experience': text_(b.experience),
    'Past Conferences': text_(b.pastConferences),
    'Fee Category': b.feeCategory,
    'Fee (INR)': b.feeAmount,
    'Payment ID': text_(b.paymentId),
    'Payment Screenshot': screenshotCell,
    'Payment Status': 'To verify'
  };
  for (var i = 0; i < MAX_CHOICES; i++) {
    var choice = b.choices[i];
    record['Committee ' + (i + 1)] = choice ? choice.committee : '';
    record['Portfolio ' + (i + 1)] = choice ? text_(choice.portfolio) : '';
  }
  var columns = BASE_HEADERS.slice();
  Object.keys(b.details).forEach(function (key) {
    columns.push(key);
    record[key] = text_(b.details[key]);
  });

  // Cells are placed by header name, so organisers can reorder or add columns.
  var headers = headers_(sheet);
  var missing = columns.filter(function (c) { return headers.indexOf(c) === -1; });
  if (missing.length) {
    sheet.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]);
    sheet.setFrozenRows(1);
    headers = headers.concat(missing);
  }

  sheet.appendRow(headers.map(function (h) {
    return Object.prototype.hasOwnProperty.call(record, h) ? record[h] : '';
  }));
  return json_({ ok: true, registrationId: regId, screenshotSaved: screenshotSaved });
}

// Saves the data-URL image into the screenshots folder and returns the file's link. The file
// keeps the folder's sharing, so only people the folder is shared with can open it.
function saveScreenshot_(dataUrl, fileName, props) {
  var match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error('not an image');
  var extension = match[1] === 'image/jpeg' ? '.jpg' : '.' + match[1].split('/')[1];
  var blob = Utilities.newBlob(Utilities.base64Decode(match[2]), match[1], fileName.slice(0, 120) + extension);
  var folderId = props.getProperty('DRIVE_FOLDER_ID');
  var folder;
  if (folderId) {
    folder = DriveApp.getFolderById(folderId);
  } else {
    var found = DriveApp.getFoldersByName(FOLDER_NAME);
    folder = found.hasNext() ? found.next() : DriveApp.createFolder(FOLDER_NAME);
  }
  return folder.createFile(blob).getUrl();
}

function headers_(sheet) {
  var width = sheet.getLastColumn();
  return width ? sheet.getRange(1, 1, 1, width).getValues()[0].map(String) : [];
}

// Asked by the website right after an email is verified, so nobody pays twice. Read-only.
function check_(b, props) {
  if (!str_(b.email, 254) || !/^\S+@\S+\.\S+$/.test(b.email)) return json_({ error: 'invalid request' });
  var sheetId = props.getProperty('SHEET_ID');
  if (!sheetId) return json_({ error: 'not configured' });
  var sheet = SpreadsheetApp.openById(sheetId).getSheetByName(TAB);
  var regId = sheet ? registeredId_(sheet, emailKey_(b.email)) : '';
  return json_({ ok: true, registered: Boolean(regId), registrationId: regId });
}

// The Reg ID already registered for this inbox, or ''.
function registeredId_(sheet, key) {
  if (sheet.getLastRow() < 2) return '';
  var headers = headers_(sheet);
  var emailCol = headers.indexOf('Email');
  var idCol = headers.indexOf('Reg ID');
  // Without these columns the duplicate check cannot run, so refuse to write.
  if (emailCol === -1 || idCol === -1) throw new Error('Email or Reg ID column missing');
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (emailKey_(rows[i][emailCol]) === key) return String(rows[i][idCol]) || 'registered';
  }
  return '';
}

// One registration per inbox: ignore case and a "+tag", and for Gmail the dots too, since
// name+2@niet.co.in and n.ame@gmail.com reach the same inbox.
function emailKey_(email) {
  var address = String(email).trim().toLowerCase();
  var at = address.lastIndexOf('@');
  if (at < 1) return address;
  var user = address.slice(0, at).split('+')[0];
  var host = address.slice(at + 1);
  if (host === 'googlemail.com') host = 'gmail.com';
  if (host === 'gmail.com') user = user.replace(/\./g, '');
  return user + '@' + host;
}

// Shape and length checks only. Portfolios are typed in from the matrix, so changing the
// matrix never requires redeploying this script.
function valid_(b) {
  var required = { name: 100, email: 254, phone: 16, institution: 150, year: 40,
    city: 80, state: 60, experience: 200 };
  for (var field in required) {
    if (!str_(b[field], required[field]) || !b[field].trim()) return false;
  }
  if (!str_(b.course, 100) || !str_(b.pastConferences, 1000)) return false;
  if (!str_(b.paymentId, 40) || !/^[A-Za-z0-9_-]*$/.test(b.paymentId)) return false;
  if (FEE_CATEGORIES.indexOf(b.feeCategory) === -1 || typeof b.feeAmount !== 'number' ||
      b.feeAmount <= 0 || b.feeAmount > 100000) return false;
  if (typeof b.screenshot !== 'string' || b.screenshot.length > MAX_BODY ||
      !/^data:image\/(jpeg|png|webp);base64,/.test(b.screenshot)) return false;
  var c = b.choices;
  if (!Array.isArray(c) || c.length < 1 || c.length > MAX_CHOICES) return false;
  for (var i = 0; i < c.length; i++) {
    var choice = c[i];
    if (!choice || typeof choice !== 'object' || COMMITTEES.indexOf(choice.committee) === -1 ||
        !str_(choice.portfolio, 100) || !choice.portfolio.trim()) {
      return false;
    }
  }
  var d = b.details;
  if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).length > 10) return false;
  for (var key in d) {
    if (BASE_HEADERS.indexOf(key) !== -1 || key.length > 60 || !str_(d[key], 600)) return false;
  }
  var digits = b.phone.replace(/\D/g, '');
  return /^\S+@\S+\.\S+$/.test(b.email) && /^[+\d\s()-]+$/.test(b.phone) &&
    digits.length >= 10 && digits.length <= 12;
}

function str_(v, max) {
  return typeof v === 'string' && v.length <= max;
}

// Protect formula-like input and keep registrants' answers as plain text.
function text_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function pad_(n) {
  var s = String(n);
  while (s.length < 3) s = '0' + s;
  return s;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
```

> The `Registrations` tab is created on the first registration. `Payment Status` starts as "To verify": change it to Verified (or anything else) as the team checks each screenshot; the script never touches it again. `Payment Screenshot` holds a link to the image in Drive, or "UPLOAD FAILED…" if Drive refused it (the registrant is then asked to email it). Extra-question columns (Press Role, Work Sample Link, Equipment, IPL Following, Auction Strategy) are added the first time someone chooses that committee. To see where people are registering from, filter or pivot on `City` and `State`. You can add columns such as "Allotted Committee" and "Allotted Portfolio" anywhere, but don't rename the headers the script created. To see everyone who wants a committee, filter `Committee 1`, `Committee 2` and `Committee 3`.

3. In **Project Settings → Script Properties**, add:
   - `SHEET_ID`: the part between `/d/` and `/edit` in the Sheet URL.
   - `WEBHOOK_SECRET`: a random secret of at least 32 characters. Generate it with `openssl rand -hex 32`.
   - `DRIVE_FOLDER_ID` (recommended): create a Drive folder for the payment screenshots, share it with the organisers who verify payments, and paste the part after `/folders/` in its URL. Without it, the script creates a folder named "CMUN 3.0 Payment Screenshots" in the script owner's Drive. Screenshots are never shared publicly.

## 2. Deploy it

1. **Deploy → New deployment → Select type: Web app**.
2. **Execute as:** Me. **Who has access:** Anyone.
3. Authorize the requested Sheets and Drive permissions. (If you deployed an earlier version without Drive, Apps Script asks again on the next deploy.)
4. Copy the **Web app URL** (ends in `/exec`).

If you edit the script later: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.

## 3. Point the site at it

Set these in `.env.local` and in Vercel (Production and Preview), then redeploy:

```
CMUN3_WEBHOOK_URL=https://script.google.com/macros/s/XXXX/exec
CMUN3_WEBHOOK_SECRET=the-same-random-secret-as-WEBHOOK_SECRET
# Email codes. Both were already set for CMUN Connect; reuse them.
REGISTRATION_SECRET=at-least-32-random-characters
BREVO_API_KEY=your-brevo-v3-api-key
```

Then submit one test registration on `/cmun-3/register` with your own email and any image as the screenshot. You should see `C3-001`, a row in the `Registrations` tab, and the image in the Drive folder. Delete the test row and image afterwards (the next ID will be `C3-002`).

## Editing later

Everything below is in `lib/cmun3-config.js` (no secrets, committed):

| Value | Purpose |
|---|---|
| `COMMITTEES[].portfolios` | portfolio list per committee (each needs at least 3) |
| `COMMITTEES[].heroLine` | the sentence under the page title |
| `COMMITTEES[].questions` | extra questions; `column` is the Sheet heading. `name` and `column` must be unique across all committees |
| `PREFERENCE_COUNT`, `MIN_PREFERENCES` | how many committees a registrant may rank (3) and must rank (1). Above 3 also needs `PREFERENCE_LABELS` and `MAX_CHOICES`/`BASE_HEADERS` in the Apps Script |
| `FEES` | the three fees and their Razorpay payment-page links |
| `CONTACTS` | the names and numbers under "Get in touch" on the registration page |
| `COMMITTEES[].feeCategory` | a flat fee for a committee, which then cannot be ranked with differently priced ones (International Press uses `press`) |
| `COMMITTEES[].noPortfolio` | `true` for a committee that asks no portfolio and has no matrix tab (International Press); it can be chosen only once, and the Sheet gets `N/A` as its portfolio |
| `COMMITTEES[].comingSoon` | `true` lists a committee but keeps it out of registration (none at present) |
| `CMUN3_OPEN` | `false` closes registrations (pages show a notice, API returns 410) |
| `CMUN3_DATE`, `CMUN3_VENUE`, `CMUN3_ELIGIBILITY` | shown in the page headers; the venue reads "To be announced" while empty |

Every CMUN 3.0 page uses the Conventus colours and serif, like the rest of the site. Each committee's photographs are in `components/cmun3Theme.js` (`PHOTOS`), and the photos in the moving strips are `MOMENTS` in the same file. **Adding a new committee** needs an entry in the config and its photos in `PHOTOS` (its page fails to build without both), plus its code in `COMMITTEES` at the top of the Apps Script. Its slug must not be `register`.

## Portfolio matrix

The page `/cmun-3/matrix` (linked from the form, the committee pages and the CMUN 3.0 menu) shows the team's Google Sheet "Conventus MUN 3.0 Matrix" itself, **read-only**, embedded in the page, with an "Open in Google Sheets" button (handy on phones). Visitors see the Sheet exactly as the team leaves it, cell colours included, as soon as it changes. Nobody can edit it from the site.

- Keep the Sheet's sharing at **"Anyone with the link: Viewer"**. Anything stricter and visitors see a Google sign-in box instead of the matrix; never give "Editor" to "Anyone with the link".
- Mark availability in the Sheet however the team likes: the Status column, cell colours, or both. The key on the Main tab (ON HOLD, ALLOTTED) is shown too.
- The Sheet's ID (between `/d/` and `/edit` in its URL) is the Vercel environment variable `CMUN3_MATRIX_SHEET_ID`, kept out of the code because the repository is public. Without it the page says the matrix is not available. Changing it needs a redeploy.

## Photographs

Committee pages reuse Conventus's own CMUN 2025 photos plus existing chamber images. The International Press header, `public/images/cmun-3/international-press.webp`, was supplied by the team. The IPL Auction photo, `public/images/cmun-3/ipl-auction.jpg` (the IPL trophy and the IPL Auction logo), was supplied by the team; it is an official IPL image, so check you may use it before the site is promoted widely.

## Not handled

- Committees and portfolios are not reserved or capped. Several people can prefer the same one, and the Secretariat allots by hand. IPL has one seat per franchise, so watch the IPL choices for oversubscription.
- Payments are not checked automatically. Each row says "To verify" until someone compares the screenshot with the Razorpay dashboard and the `Fee (INR)` column.
- Someone who is allotted a committee with a different fee from their first choice is not charged or refunded automatically.
- There is no rate limit beyond the hidden spam-trap field. The email codes are capped only by Brevo's daily sending limit, and a code can be retried until it expires (10 minutes).
