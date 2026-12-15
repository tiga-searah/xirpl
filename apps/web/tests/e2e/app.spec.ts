import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';

const WEB_ORIGIN = new URL(
  process.env.PW_BASE_URL ||
    `http://127.0.0.1:${process.env.PW_WEB_PORT || '3619'}`,
).origin;

async function setAuthCookie(
  context: BrowserContext,
  role: 'admin' | 'student',
) {
  await context.addCookies([
    {
      name: 'access_token',
      value: role,
      url: WEB_ORIGIN,
    },
  ]);
}

function attachRuntimeGuards(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  const serverErrors: string[] = [];
  let offlineAnalyticsFailed = false;

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  page.on('requestfailed', (req) => {
    const url = req.url();
    if (url.startsWith('https://analytics-xirpl.tigasearah.my.id/')) {
      offlineAnalyticsFailed = true;
      return;
    }
    failedRequests.push(`${req.failure()?.errorText ?? 'failed'} ${url}`);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('response', (res) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    assertClean: async () => {
      await page.waitForLoadState('networkidle');
      const brokenImages = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return imgs
          .filter((img) => {
            const style = window.getComputedStyle(img);
            return (
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              img.offsetParent !== null &&
              img.complete &&
              img.naturalWidth === 0
            );
          })
          .map((img) => img.getAttribute('src'));
      });
      const unexpectedConsoleErrors = offlineAnalyticsFailed
        ? consoleErrors.filter(
            (text) =>
              text !==
              'Failed to load resource: net::ERR_INTERNET_DISCONNECTED',
          )
        : consoleErrors;
      expect(pageErrors, 'Expected zero uncaught pageerror events').toEqual([]);
      expect(
        failedRequests,
        'Expected zero failed local/API network requests',
      ).toEqual([]);
      expect(
        unexpectedConsoleErrors,
        'Expected zero unexpected console.error messages',
      ).toEqual([]);
      expect(serverErrors, 'Expected zero 5xx HTTP responses').toEqual([]);
      expect(brokenImages, 'Expected zero broken visible images').toEqual([]);
    },
  };
}

test.describe('Public routes, navigation, sidebar & theme', () => {
  test('navigates public routes and verifies schedules & albums interactions', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);

    // Home
    await page.goto('/');
    await expect(page).toHaveTitle(/Home \| XI RPL/);
    await expect(page.getByText('Informasi', { exact: true })).toBeVisible();
    await guards.assertClean();

    // Albums: open album, open photo modal, zoom via dblclick, keyboard nav, Escape close
    await page.goto('/albums');
    await expect(
      page.getByRole('heading', { name: 'Galeri Momen' }),
    ).toBeVisible();
    const firstAlbum = page
      .locator('button[aria-label^="Buka album "]')
      .first();
    await firstAlbum.click();
    await expect(
      page.getByRole('button', { name: 'Semua album' }),
    ).toBeVisible();

    const firstPhoto = page.locator('button.photo-tile').first();
    await firstPhoto.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Double click to zoom
    const modalImageBox = dialog.locator('.modal-image');
    await modalImageBox.dblclick();
    await expect(dialog.getByText('Zoom: 2.0x')).toBeVisible();

    // Keyboard next & escape
    const counterTextBefore = await dialog
      .locator('p')
      .filter({ hasText: 'dari' })
      .first()
      .textContent();
    await page.keyboard.press('ArrowRight');
    const counterTextAfter = await dialog
      .locator('p')
      .filter({ hasText: 'dari' })
      .first()
      .textContent();
    expect(counterTextAfter).not.toBe(counterTextBefore);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await guards.assertClean();

    // Subject schedule: timeline -> grid -> timeline
    await page.goto('/schedules/subject');
    await expect(
      page.getByRole('heading', { name: 'Jadwal Hari Ini' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Grid' }).click();
    await expect(
      page.getByRole('heading', { name: 'Jadwal Pelajaran' }),
    ).toBeVisible();
    await expect(page.getByText('Wali Kelas')).toBeVisible();
    await page.getByRole('button', { name: 'Timeline' }).click();
    await expect(
      page.getByRole('heading', { name: 'Jadwal Hari Ini' }),
    ).toBeVisible();
    await guards.assertClean();

    // Picket schedule
    await page.goto('/schedules/picket');
    await expect(
      page.getByRole('heading', { name: 'Jadwal Piket' }),
    ).toBeVisible();
    await expect(page.getByText('Senin', { exact: true })).toBeVisible();
    await expect(page.getByText('Jumat', { exact: true })).toBeVisible();
    await guards.assertClean();
  });

  test('persists desktop sidebar state via cookie and toggles mobile sheet', async ({
    page,
    context,
  }) => {
    const guards = attachRuntimeGuards(page);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const sidebarWrapper = page.locator('[data-slot="sidebar"]').first();
    await expect(sidebarWrapper).toHaveAttribute('data-state', 'collapsed');

    await page.getByRole('button', { name: 'Buka menu' }).click();
    await expect(sidebarWrapper).toHaveAttribute('data-state', 'expanded');

    const cookies = await context.cookies();
    const sidebarCookie = cookies.find((c) => c.name === 'sidebar_state');
    expect(sidebarCookie?.value).toBe('true');

    // Reload preserves expanded sidebar
    await page.reload();
    await expect(sidebarWrapper).toHaveAttribute('data-state', 'expanded');

    await page
      .locator('[data-slot="sidebar"]')
      .getByRole('button', { name: 'Tutup menu' })
      .click();
    await expect(sidebarWrapper).toHaveAttribute('data-state', 'collapsed');

    // Mobile sheet toggle
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Buka menu' }).click();
    const mobileSheet = page.locator(
      '[data-sidebar="sidebar"][data-mobile="true"]',
    );
    await expect(mobileSheet).toBeVisible();

    await mobileSheet.getByRole('link', { name: 'Album' }).click();
    await expect(page).toHaveURL(/\/albums$/);
    await expect(mobileSheet).toBeHidden();
    await guards.assertClean();
  });

  test('toggles light/dark theme and sets data-day-theme attribute', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);

    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');

    const dayTheme = await page.evaluate(
      () => document.documentElement.dataset.dayTheme,
    );
    expect(['default', 'green', 'yellow']).toContain(dayTheme);

    await page.getByRole('button', { name: 'Profil' }).click();
    await page.getByRole('menuitem', { name: /Mode Gelap/i }).click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.classList.contains('dark'),
        ),
      )
      .toBe(true);
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.classList.contains('vt-active'),
        ),
      )
      .toBe(false);

    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Profil' }).click();
    await page.getByRole('menuitem', { name: /Mode Terang/i }).click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.classList.contains('dark'),
        ),
      )
      .toBe(false);

    await guards.assertClean();
  });
});

test.describe('Auth redirects, login & error page', () => {
  test('redirects logged-out users from protected and admin routes and renders /error', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);

    for (const protectedPath of [
      '/habit',
      '/leaderboard',
      '/bazzar-orders',
      '/admin',
      '/admin/habit',
    ]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(
        new RegExp(`/login\\?r=${encodeURIComponent(protectedPath)}`),
      );
      await expect(
        page.getByRole('button', { name: /Lanjutkan dengan Google/i }),
      ).toBeVisible();
    }

    await page.goto('/error?code=NOT_ALLOWED');
    await expect(page.getByText('Gagal masuk ke XI RPL')).toBeVisible();
    await expect(
      page.getByText(/belum terdaftar sebagai anggota kelas/i),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ke beranda' })).toBeVisible();

    await guards.assertClean();
  });
});

test.describe('Protected user flows', () => {
  test('habit journal loads, saves fields via mock API, switches calendar dates & displays stats', async ({
    page,
    context,
  }) => {
    await setAuthCookie(context, 'student');
    const guards = attachRuntimeGuards(page);

    await page.goto('/habit');
    await expect(
      page.getByRole('heading', { name: 'Jurnal Kebiasaan' }),
    ).toBeVisible();
    await expect(page.getByText('Statistik')).toBeVisible();

    // Toggle Salat Ba'diah Isya and wait for debounced PUT /journals
    const savePromise = page.waitForRequest(
      (req) => req.url().endsWith('/journals') && req.method() === 'PUT',
    );
    await page.getByLabel("Salat Ba'diah Isya").click();
    const saveReq = await savePromise;
    const payload = saveReq.postDataJSON() as { prayed_badiyah_isya?: boolean };
    expect(payload.prayed_badiyah_isya).toBe(true);

    // Click an earlier enabled date on calendar (falling back to previous month if today is day 1)
    const nonTodayDays = page.locator(
      'button[aria-label*="modul selesai"]:not([disabled]):not([aria-current="date"])',
    );
    if ((await nonTodayDays.count()) === 0) {
      await page
        .getByRole('button', { name: 'Bulan sebelumnya' })
        .first()
        .click();
      await expect(nonTodayDays.first()).toBeVisible();
    }
    await nonTodayDays.first().click();
    await expect(page).toHaveURL(/\?date=\d{4}-\d{2}-\d{2}$/);
    await expect(page.getByText('Catatan tanggal ini terkunci.')).toBeVisible();
    await page.getByRole('button', { name: 'Ke hari ini' }).click();
    await expect(page.getByText('Catatan tanggal ini terkunci.')).toBeHidden();

    await guards.assertClean();
  });

  test('leaderboard loads podium, list, and month switcher', async ({
    page,
    context,
  }) => {
    await setAuthCookie(context, 'student');
    const guards = attachRuntimeGuards(page);

    await page.goto('/leaderboard');
    await expect(
      page.getByRole('heading', { name: 'Papan Peringkat' }),
    ).toBeVisible();
    await expect(page.getByText('Dina Lestari')).toBeVisible();
    await expect(page.getByText('Budi Santoso')).toBeVisible();
    await expect(page.getByText('Kamu').first()).toBeVisible();

    const prevMonthReq = page.waitForRequest((req) =>
      req.url().includes('/leaderboard?month='),
    );
    await page.getByRole('button', { name: 'Bulan sebelumnya' }).click();
    await prevMonthReq;
    await expect(
      page.getByRole('button', { name: 'Bulan berikutnya' }),
    ).toBeEnabled();

    await guards.assertClean();
  });

  test('bazzar-orders supports grouping, table view, and sorting', async ({
    page,
    context,
  }) => {
    await setAuthCookie(context, 'student');
    const guards = attachRuntimeGuards(page);

    await page.goto('/bazzar-orders');
    await expect(
      page.getByRole('heading', { name: 'Pesanan Bazzar' }),
    ).toBeVisible();
    await expect(page.getByText('Raka')).toBeVisible();
    await expect(page.getByText('Siti')).toBeVisible();

    // Group by item
    await page.getByRole('button', { name: 'Grup berdasarkan item' }).click();
    await expect(
      page.locator('details summary').filter({ hasText: 'Pangsit Sitt' }),
    ).toBeVisible();
    await expect(
      page.locator('details summary').filter({ hasText: 'Es Lemon Tea Mager' }),
    ).toBeVisible();

    // Group by students
    await page.getByRole('button', { name: 'Grup berdasarkan murid' }).click();
    await expect(page.getByText('5 murid')).toBeVisible();

    // Back to ungrouped & switch to table view
    await page.getByRole('button', { name: 'Tanpa grup' }).click();
    await page.getByRole('button', { name: 'Tampilan tabel' }).click();
    const table = page.getByRole('table');
    await expect(table).toBeVisible();

    // Sort by Pelanggan column
    const customerHeader = table.getByRole('columnheader', {
      name: 'Pelanggan',
    });
    await customerHeader.click();
    await expect(customerHeader).toHaveAttribute('aria-sort', 'ascending');
    await customerHeader.click();
    await expect(customerHeader).toHaveAttribute('aria-sort', 'descending');

    // Open sort dropdown
    await page.getByRole('button', { name: 'Urutkan pesanan' }).click();
    await expect(page.getByText('Urutkan berdasarkan')).toBeVisible();
    await page.keyboard.press('Escape');

    await guards.assertClean();
  });
});

test.describe('Admin server guard & dashboard flows', () => {
  test('denies non-admin student with Guard forbidden view', async ({
    page,
    context,
  }) => {
    await setAuthCookie(context, 'student');
    const guards = attachRuntimeGuards(page);

    await page.goto('/admin');
    await expect(page.getByText('Halaman khusus pengajar')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Ke jurnal saya' }),
    ).toBeVisible();

    await page.goto('/admin/habit');
    await expect(page.getByText('Halaman khusus pengajar')).toBeVisible();

    await guards.assertClean();
  });

  test('allows admin to inspect dashboard, filter table, switch month, view member detail & proof modal', async ({
    page,
    context,
  }) => {
    await setAuthCookie(context, 'admin');
    const guards = attachRuntimeGuards(page);

    // /habit/admin redirects to /admin/habit
    await page.goto('/habit/admin');
    await expect(page).toHaveURL(/\/admin\/habit$/);

    // /admin home
    await page.goto('/admin');
    await expect(page.getByText('Admin Panel')).toBeVisible();
    await page.getByRole('link', { name: /Dashboard Kebiasaan/i }).click();
    await expect(page).toHaveURL(/\/admin\/habit$/);

    await expect(
      page.getByRole('heading', { name: 'Dasbor Kebiasaan' }),
    ).toBeVisible();
    await expect(page.getByText('Rata-rata kelas')).toBeVisible();
    await expect(page.getByText('Budi Santoso')).toBeVisible();

    // Filter member table
    const searchInput = page.getByPlaceholder('Cari nama atau NIS');
    await searchInput.fill('Citra');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.getByText('Citra Dewi')).toBeVisible();
    await searchInput.fill('');
    await expect(page.locator('tbody tr')).toHaveCount(5);

    // Month switcher triggers refetch
    const statsReq = page.waitForRequest((req) =>
      req.url().includes('/journals/stats?month='),
    );
    await page.getByRole('button', { name: 'Bulan sebelumnya' }).click();
    await statsReq;
    await page.getByRole('button', { name: 'Bulan berikutnya' }).click();

    // Open member detail -> updates ?member=<nis>
    await page.locator('tbody tr', { hasText: 'Budi Santoso' }).click();
    await expect(page).toHaveURL(/\/admin\/habit\?member=1002$/);
    await expect(
      page.getByRole('heading', { name: 'Budi Santoso' }),
    ).toBeVisible();
    await expect(page.getByText(/NIS 1002/)).toBeVisible();

    // Reload keeps ?member=1002 state
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Budi Santoso' }),
    ).toBeVisible();

    // Pick day 1 on member heat calendar -> loads DayDetail -> open ProofModal
    await page
      .locator('button[aria-label^="1 "]')
      .filter({ hasText: /^1$/ })
      .first()
      .click();
    const proofBtn = page.getByRole('button', { name: 'Lihat bukti' }).first();
    await expect(proofBtn).toBeVisible();
    await proofBtn.click();

    const proofDialog = page.getByRole('dialog', { name: /Bukti Olahraga/i });
    await expect(proofDialog).toBeVisible();
    await expect(
      proofDialog.locator('img[alt="Bukti Olahraga"]'),
    ).toBeVisible();
    await guards.assertClean();

    await page.keyboard.press('Escape');
    await expect(proofDialog).toBeHidden();

    // Back to member list
    await page.getByRole('button', { name: 'Semua anggota' }).click();
    await expect(page).toHaveURL(/\/admin\/habit$/);
    await expect(page.getByPlaceholder('Cari nama atau NIS')).toBeVisible();

    await guards.assertClean();
  });
});

test.describe('Performance, Core Web Vitals & bundle budgets', () => {
  test('meets LCP <= 2500ms, CLS <= 0.1 and client chunk budgets', async ({
    page,
    context,
  }) => {
    await setAuthCookie(context, 'admin');

    await page.addInitScript(() => {
      type PerfState = { lcp: number; cls: number };
      const state: PerfState = { lcp: 0, cls: 0 };
      (window as unknown as { __cwv?: PerfState }).__cwv = state;

      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          state.lcp = Math.max(state.lcp, entry.startTime);
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });

      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & {
            hadRecentInput?: boolean;
            value?: number;
          };
          if (!shift.hadRecentInput && typeof shift.value === 'number') {
            state.cls += shift.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });

    const metrics: Array<{ route: string; lcpMs: number; cls: number }> = [];
    for (const route of ['/', '/schedules/subject', '/habit', '/admin/habit']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);

      const cwv = await page.evaluate(() => {
        const w = window as unknown as {
          __cwv?: { lcp: number; cls: number };
        };
        return w.__cwv ?? { lcp: 0, cls: 0 };
      });

      expect(cwv.lcp, `${route} LCP should be <= 2500ms`).toBeLessThanOrEqual(
        2500,
      );
      expect(cwv.cls, `${route} CLS should be <= 0.1`).toBeLessThanOrEqual(0.1);
      metrics.push({
        route,
        lcpMs: Math.round(cwv.lcp),
        cls: Number(cwv.cls.toFixed(4)),
      });
    }

    const immutableDir = resolve(
      import.meta.dirname,
      '../../build/client/_app/immutable',
    );
    expect(existsSync(immutableDir)).toBe(true);

    const jsSizes: Array<{ file: string; bytes: number }> = [];
    const cssSizes: Array<{ file: string; bytes: number }> = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = resolve(dir, name);
        const st = statSync(full);
        if (st.isDirectory()) {
          walk(full);
        } else if (name.endsWith('.js')) {
          jsSizes.push({ file: name, bytes: st.size });
        } else if (name.endsWith('.css')) {
          cssSizes.push({ file: name, bytes: st.size });
        }
      }
    };
    walk(immutableDir);

    jsSizes.sort((a, b) => b.bytes - a.bytes);
    cssSizes.sort((a, b) => b.bytes - a.bytes);

    expect(jsSizes.length).toBeGreaterThan(0);
    expect(cssSizes.length).toBeGreaterThan(0);
    expect(jsSizes[0]!.bytes).toBeLessThanOrEqual(250 * 1024);
    expect(cssSizes[0]!.bytes).toBeLessThanOrEqual(250 * 1024);

    writeFileSync(
      resolve(import.meta.dirname, '../../test-results/perf-report.json'),
      JSON.stringify(
        {
          metrics,
          largestJsChunks: jsSizes.slice(0, 5),
          largestCssChunks: cssSizes.slice(0, 5),
        },
        null,
        2,
      ),
    );
  });
});
