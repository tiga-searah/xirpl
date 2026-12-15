const students = [
  {
    id: 'u-1',
    nis: 1001,
    name: 'Aria Putra',
    avatar_url: null,
    gender: 'male',
    role: 'developer',
    islamic_org: 'nu',
  },
  {
    id: 'u-2',
    nis: 1002,
    name: 'Budi Santoso',
    avatar_url: null,
    gender: 'male',
    role: 'member',
    islamic_org: 'mu',
  },
  {
    id: 'u-3',
    nis: 1003,
    name: 'Citra Dewi',
    avatar_url: null,
    gender: 'female',
    role: 'member',
    islamic_org: 'nu',
  },
  {
    id: 'u-4',
    nis: 1004,
    name: 'Dina Lestari',
    avatar_url: null,
    gender: 'female',
    role: 'leader',
    islamic_org: 'nu',
  },
  {
    id: 'u-5',
    nis: 1005,
    name: 'Eko Pratama',
    avatar_url: null,
    gender: 'male',
    role: 'member',
    islamic_org: 'mu',
  },
] as const;

const adminUser = {
  id: 'u-1',
  email: 'aria@smkn1kandeman.sch.id',
  username: 'aria',
  display_name: 'Aria Putra',
  avatar_url: null,
  nis: 1001,
  bio: 'XI RPL',
  gender: 'male',
  role: 'developer',
  islamic_org: 'nu',
  created_at: '2026-01-01T00:00:00.000Z',
};

const studentUser = {
  id: 'u-2',
  email: 'budi@smkn1kandeman.sch.id',
  username: 'budi',
  display_name: 'Budi Santoso',
  avatar_url: null,
  nis: 1002,
  bio: 'XI RPL',
  gender: 'male',
  role: 'member',
  islamic_org: 'mu',
  created_at: '2026-01-01T00:00:00.000Z',
};

const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const monthStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;

const scores = [
  { date: `${monthStr}-01`, score: 100 },
  { date: `${monthStr}-02`, score: 85 },
  { date: `${monthStr}-03`, score: 90 },
  { date: `${monthStr}-04`, score: 75 },
  { date: `${monthStr}-05`, score: 100 },
];

type JournalRecord = {
  prayed_dhuha: boolean | null;
  prayed_tahajud: boolean | null;
  prayed_qabliyah_fajr: boolean | null;
  prayed_badiyah_isya: boolean | null;
  did_sport: boolean | null;
  sport_type: string | null;
  sport_duration: number | null;
  sport_proof_url: string | null;
  sport_skip_reason: string | null;
  did_study: boolean | null;
  study_about: string | null;
  study_media: string | null;
  study_start_proof_url: string | null;
  study_end_proof_url: string | null;
  study_skip_reason: string | null;
};

const journalSample: JournalRecord = {
  prayed_dhuha: true,
  prayed_tahajud: true,
  prayed_qabliyah_fajr: true,
  prayed_badiyah_isya: false,
  did_sport: true,
  sport_type: 'Lari',
  sport_duration: 30,
  sport_proof_url: null,
  sport_skip_reason: null,
  did_study: true,
  study_about: 'SvelteKit & TypeScript',
  study_media: 'Dokumentasi Resmi',
  study_start_proof_url: null,
  study_end_proof_url: null,
  study_skip_reason: null,
};

const memberJournalSample: JournalRecord = {
  ...journalSample,
  sport_proof_url: 'proof-sample.png',
};

const savedJournals = new Map<string, JournalRecord>();

const checkSample = {
  date: today,
  is_checked: true,
  type: 'school',
  checked_in_at: `${today}T06:45:00+07:00`,
  checked_out_at: null,
};

// 1x1 transparent PNG
const SAMPLE_PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  ),
  (c) => c.charCodeAt(0),
);

function parseCookies(cookieHeader: string | null): Map<string, string> {
  const out = new Map<string, string>();
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out.set(key, val);
  }
  return out;
}

function resolveUser(cookieHeader: string | null) {
  const cookies = parseCookies(cookieHeader);
  const token = cookies.get('access_token');
  if (!token || token === 'logged_out' || token === 'expired') return null;
  if (token === 'student' || token === 'u-2') return studentUser;
  return adminUser;
}

const port = Number(process.env.MOCK_API_PORT || 3618);

const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(req) {
    const url = new URL(req.url);
    const origin = req.headers.get('origin') || 'http://127.0.0.1:3619';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    };
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    const json = (data: unknown, status = 200, extra?: HeadersInit) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...headers, ...extra },
      });

    const p = url.pathname;

    if (p === '/health') {
      return json({ ok: true });
    }

    if (p.startsWith('/s3/') && req.method === 'GET') {
      return new Response(SAMPLE_PNG, {
        status: 200,
        headers: {
          ...headers,
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=60',
        },
      });
    }

    if (p === '/auth/refresh' && req.method === 'POST') {
      const cookies = parseCookies(req.headers.get('cookie'));
      if (cookies.get('refresh_token') === 'valid') {
        return json(
          {
            success: true,
            message: 'Refreshed',
            data: { access_token: 'admin' },
          },
          200,
          { 'Set-Cookie': 'access_token=admin; Path=/; SameSite=Lax' },
        );
      }
      return json({ success: false, message: 'Unauthorized' }, 401);
    }

    if (p === '/auth/logout' && req.method === 'POST') {
      return json({ success: true, message: 'Logged out', data: null }, 200, {
        'Set-Cookie': 'access_token=; Max-Age=0; Path=/',
      });
    }

    if (p === '/me') {
      const user = resolveUser(req.headers.get('cookie'));
      if (!user) {
        return json({ success: false, message: 'Unauthorized' }, 401);
      }
      return json({ success: true, message: 'Me', data: user });
    }

    if (p === '/users/students') {
      return json({ success: true, message: 'Students', data: students });
    }

    if (p === '/calendar/holidays') {
      return json({ success: true, message: 'Holidays', data: [] });
    }

    if (p === '/checkins/streak') {
      return json({
        success: true,
        message: 'Streak',
        data: { streak: 5, since: today },
      });
    }

    if (p === '/checkins/recap') {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Recap',
        data: {
          month: requestedMonth,
          rate: 90,
          miss_count: 1,
          check_count: 10,
          late_count: 1,
          recap: [checkSample],
        },
      });
    }

    if (p === '/checkins/students') {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Students checkins',
        data: {
          month: requestedMonth,
          students: students.map((s, i) => ({
            user_id: s.id,
            rate: 95 - i * 8,
            miss_count: i,
            check_count: 10 - i,
            late_count: i % 2,
          })),
        },
      });
    }

    if (p === '/checkins/check-in' && req.method === 'POST') {
      return json({ success: true, message: 'Checked in', data: checkSample });
    }

    if (p.startsWith('/checkins/')) {
      return json({ success: true, message: 'Check', data: checkSample });
    }

    if (p === '/journals/recap') {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Recap',
        data: {
          month: requestedMonth,
          rate: 80,
          average_score: 90,
          total_score: 450,
          average_score_each: {
            checkins: 28,
            prays: 16,
            sports: 22,
            studies: 24,
          },
          total_score_each: {
            checkins: 140,
            prays: 80,
            sports: 110,
            studies: 120,
          },
          elapsed_days: 5,
          scores,
        },
      });
    }

    if (p === '/journals/stats') {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Stats',
        data: {
          month: requestedMonth,
          average_score: 84,
          total_score: 2100,
          average_score_each: {
            checkins: 27,
            prays: 16,
            sports: 20,
            studies: 21,
          },
          total_score_each: {
            checkins: 675,
            prays: 400,
            sports: 500,
            studies: 525,
          },
          student_count: 5,
          elapsed_days: 5,
          scores,
          score_distribution: {
            '0-20': 0,
            '21-40': 0,
            '41-60': 1,
            '61-80': 1,
            '81-100': 3,
          },
          completed_days: 12,
          students_on_streaks: 4,
          late_count: 2,
          need_attention_count: 1,
        },
      });
    }

    if (p === '/journals/students') {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Students journals',
        data: {
          month: requestedMonth,
          elapsed_days: 5,
          students: students.map((s, i) => ({
            user_id: s.id,
            average_score: 94 - i * 11,
            total_score: (94 - i * 11) * 5,
            average_score_each: {
              checkins: 28 - i * 2,
              prays: 18 - i * 2,
              sports: 24 - i * 3,
              studies: 24 - i * 4,
            },
            total_score_each: {
              checkins: (28 - i * 2) * 5,
              prays: (18 - i * 2) * 5,
              sports: (24 - i * 3) * 5,
              studies: (24 - i * 4) * 5,
            },
          })),
        },
      });
    }

    if (p === '/journals' && req.method === 'PUT') {
      const body = (await req.json()) as JournalRecord & { date?: string };
      const targetDate = body.date || today;
      savedJournals.set(targetDate, { ...journalSample, ...body });
      return json({
        success: true,
        message: 'Saved',
        data: savedJournals.get(targetDate),
      });
    }

    if (p.startsWith('/journals/')) {
      const targetDate = p.slice('/journals/'.length);
      return json({
        success: true,
        message: 'Journal',
        data: savedJournals.get(targetDate) ?? journalSample,
      });
    }

    if (p.startsWith('/users/') && p.includes('/journals/recap')) {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Recap',
        data: {
          month: requestedMonth,
          rate: 80,
          average_score: 90,
          total_score: 450,
          average_score_each: {
            checkins: 28,
            prays: 16,
            sports: 22,
            studies: 24,
          },
          total_score_each: {
            checkins: 140,
            prays: 80,
            sports: 110,
            studies: 120,
          },
          elapsed_days: 5,
          scores,
        },
      });
    }

    if (p.startsWith('/users/') && p.includes('/checkins/recap')) {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Recap',
        data: {
          month: requestedMonth,
          rate: 90,
          miss_count: 1,
          check_count: 10,
          late_count: 1,
          recap: [checkSample],
        },
      });
    }

    if (p.startsWith('/users/') && p.includes('/checkins/streak')) {
      return json({
        success: true,
        message: 'Streak',
        data: { streak: 5, since: today },
      });
    }

    if (p.startsWith('/users/') && p.includes('/journals/')) {
      return json({
        success: true,
        message: 'Journal',
        data: memberJournalSample,
      });
    }

    if (p.startsWith('/users/') && p.includes('/checkins/')) {
      return json({ success: true, message: 'Check', data: checkSample });
    }

    if (p === '/leaderboard') {
      const requestedMonth = url.searchParams.get('month') || monthStr;
      return json({
        success: true,
        message: 'Leaderboard',
        data: {
          month: requestedMonth,
          entries: [
            {
              rank: 1,
              user_id: 'u-4',
              nis: 1004,
              name: 'Dina Lestari',
              avatar_url: null,
              streak: 9,
              points: 500,
            },
            {
              rank: 2,
              user_id: 'u-1',
              nis: 1001,
              name: 'Aria Putra',
              avatar_url: null,
              streak: 5,
              points: 450,
            },
            {
              rank: 3,
              user_id: 'u-3',
              nis: 1003,
              name: 'Citra Dewi',
              avatar_url: null,
              streak: 4,
              points: 425,
            },
            {
              rank: 4,
              user_id: 'u-2',
              nis: 1002,
              name: 'Budi Santoso',
              avatar_url: null,
              streak: 2,
              points: 350,
            },
            {
              rank: 5,
              user_id: 'u-5',
              nis: 1005,
              name: 'Eko Pratama',
              avatar_url: null,
              streak: 0,
              points: 275,
            },
          ],
        },
      });
    }

    if (p === '/bazzar-orders') {
      return json({
        success: true,
        message: 'Orders',
        data: [
          {
            id: '00000000-0000-0000-0000-000000000001',
            customer_name: 'Raka',
            seller: 'Aria Putra',
            food_quantity: 2,
            drink_quantity: 1,
            food_flavors: ['pedas', 'balado+manis'],
            price: 15000,
            note: 'Bungkus terpisah',
            done: false,
            created_at: '2026-12-15T01:00:00.000Z',
            updated_at: '2026-12-15T01:00:00.000Z',
          },
          {
            id: '00000000-0000-0000-0000-000000000002',
            customer_name: 'Siti',
            seller: 'Dina Lestari',
            food_quantity: 1,
            drink_quantity: 0,
            food_flavors: ['original'],
            price: 5000,
            note: null,
            done: true,
            created_at: '2026-12-15T00:30:00.000Z',
            updated_at: '2026-12-15T00:45:00.000Z',
          },
        ],
      });
    }

    if (p === '/notifications/subscriptions') {
      return json({
        success: true,
        message: 'Subs',
        data: { enabled: false, publicKey: null },
      });
    }

    return json({ success: false, message: 'Not found' }, 404);
  },
});

console.log(`Mock API listening on ${server.url}`);
