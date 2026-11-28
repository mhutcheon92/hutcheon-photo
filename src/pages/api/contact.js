// Contact form handler. Runs as a Vercel function (the rest of the site is static).
// Sends each enquiry to Michael's inbox through Resend's HTTP API (no SDK, no new dependency).
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY      required in production
//   CONTACT_TO_EMAIL    where enquiries go (required in production)
//   CONTACT_FROM_EMAIL  optional, e.g. "Website <hello@michaelhutcheon.com>" once the domain is
//                       verified in Resend. Defaults to Resend's test sender, which can only
//                       deliver to the Resend account owner's own address.

export const prerender = false;

const TYPES = {
  elopement: 'Elopement',
  engagement: 'Engagement / couples session',
  family: 'Family session',
  'mini-session': 'Mini-session',
  other: 'Something else',
};

const FIELDS = [
  ['type', 'What are you planning?'],
  ['date', 'Date or timeframe'],
  ['location', 'Location'],
  ['who', "Who's coming"],
  ['referral', 'How they heard about you'],
  ['message', 'Their plans'],
];

const env = (key) => process.env[key] ?? import.meta.env[key];
const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export async function POST({ request, redirect }) {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const reply = (ok, status, error) =>
    wantsJson
      ? new Response(JSON.stringify({ ok, error }), { status, headers: { 'content-type': 'application/json' } })
      : redirect(ok ? '/contact?sent=1' : '/contact?error=1', 303);

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(false, 400, 'bad-request');
  }

  // Honeypot: real people never see this field. Pretend it worked so bots don't retry.
  if (clean(form.get('company'))) return reply(true, 200);

  const data = {
    name: clean(form.get('name'), 120),
    email: clean(form.get('email'), 200),
    type: TYPES[clean(form.get('type'), 40)] ?? '',
    date: clean(form.get('date')),
    location: clean(form.get('location')),
    who: clean(form.get('who')),
    referral: clean(form.get('referral'), 60),
    message: clean(form.get('message'), 5000),
  };

  if (!data.name || !isEmail(data.email) || !data.type) return reply(false, 400, 'invalid');

  const text = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    ...FIELDS.map(([key, label]) => `${label}: ${data[key] || '—'}`),
  ].join('\n\n');

  const apiKey = env('RESEND_API_KEY');
  const to = env('CONTACT_TO_EMAIL');

  if (!apiKey || !to) {
    if (import.meta.env.DEV) {
      console.log('[contact] No RESEND_API_KEY / CONTACT_TO_EMAIL set; enquiry not sent:\n' + text);
      return reply(true, 200);
    }
    console.error('[contact] RESEND_API_KEY or CONTACT_TO_EMAIL is missing');
    return reply(false, 500, 'not-configured');
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env('CONTACT_FROM_EMAIL') || 'Website enquiry <onboarding@resend.dev>',
        to: [to],
        reply_to: data.email,
        subject: `New enquiry: ${data.type} from ${data.name}`,
        text,
      }),
    });
    if (!res.ok) {
      console.error('[contact] Resend error', res.status, await res.text());
      return reply(false, 502, 'send-failed');
    }
  } catch (err) {
    console.error('[contact] Resend request failed', err);
    return reply(false, 502, 'send-failed');
  }

  return reply(true, 200);
}
