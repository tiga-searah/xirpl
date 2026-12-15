import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { comparePngFiles, type PngDiffResult } from './png-compare.ts';

const WEB_ORIGIN = new URL(process.env.PW_BASE_URL || 'http://127.0.0.1:3619')
  .origin;

const OUT_DIR = resolve(
  import.meta.dirname,
  '../../test-results/visual-parity',
);
const BASELINE_DIR =
  process.env.BASELINE_DIR ||
  '/home/znenn/.gemini/antigravity-cli/brain/d38b3c79-0b2e-4574-8e12-c5b297843f06/baseline';

interface VisualCase {
  name: string;
  path: string;
  auth: boolean;
}

const ROUTES: VisualCase[] = [
  { name: 'web-home', path: '/', auth: false },
  { name: 'web-albums', path: '/albums', auth: false },
  { name: 'web-schedules-subject', path: '/schedules/subject', auth: false },
  { name: 'web-schedules-picket', path: '/schedules/picket', auth: false },
  { name: 'web-habit', path: '/habit', auth: true },
  { name: 'web-leaderboard', path: '/leaderboard', auth: true },
  { name: 'web-bazzar-orders', path: '/bazzar-orders', auth: true },
  { name: 'web-login', path: '/login', auth: false },
  { name: 'web-error', path: '/error?code=NOT_ALLOWED', auth: false },
  { name: 'admin-home', path: '/admin', auth: true },
  { name: 'admin-habit', path: '/admin/habit', auth: true },
];

const VIEWPORTS = [
  { label: 'desktop', width: 1280, height: 800 },
  { label: 'tablet', width: 768, height: 1024 },
  { label: 'mobile', width: 390, height: 844 },
] as const;

const DARK_CASES = [
  ROUTES[0]!, // web-home
  ROUTES[4]!, // web-habit
  ROUTES[9]!, // admin-home
  ROUTES[10]!, // admin-habit
];

interface ParityEntry {
  filename: string;
  route: string;
  viewport: string;
  colorScheme: 'light' | 'dark';
  scrollWidth: number;
  scrollHeight: number;
  brokenImages: number;
  diff?: PngDiffResult;
}

async function waitForSettled(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

async function checkLayoutHealth(
  page: Page,
  expectedWidth: number,
  expectedMinHeight: number,
) {
  return page.evaluate(
    ({ minH, maxW }) => {
      const doc = document.documentElement;
      const bodyText = (document.body.textContent ?? '').trim();
      const brokenImages = Array.from(document.querySelectorAll('img')).filter(
        (img) => {
          const style = window.getComputedStyle(img);
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            img.offsetParent !== null &&
            img.complete &&
            img.naturalWidth === 0
          );
        },
      ).length;
      return {
        scrollWidth: doc.scrollWidth,
        scrollHeight: doc.scrollHeight,
        textLength: bodyText.length,
        brokenImages,
        isDark: doc.classList.contains('dark'),
        overflowsX: doc.scrollWidth > maxW + 1,
        hasReasonableHeight: doc.scrollHeight >= Math.floor(minH * 0.5),
      };
    },
    { minH: expectedMinHeight, maxW: expectedWidth },
  );
}

test.describe('Visual & layout parity matrix (38 views)', () => {
  test('captures all 38 viewports/states and validates layout & baseline parity', async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    mkdirSync(OUT_DIR, { recursive: true });

    const baselineAvailable = existsSync(BASELINE_DIR);
    const report: ParityEntry[] = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      await context.addCookies([
        { name: 'access_token', value: 'admin', url: WEB_ORIGIN },
      ]);
      const page = await context.newPage();

      const pageErrors: string[] = [];
      const serverErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 500) {
          serverErrors.push(`${res.status()} ${res.url()}`);
        }
      });

      for (const route of ROUTES) {
        if (!route.auth) {
          await context.clearCookies();
        } else {
          await context.addCookies([
            { name: 'access_token', value: 'admin', url: WEB_ORIGIN },
          ]);
        }

        await page.goto(route.path);
        await waitForSettled(page);

        const health = await checkLayoutHealth(page, vp.width, vp.height);
        expect(
          health.overflowsX,
          `${route.name}-${vp.label} horizontal overflow (${health.scrollWidth} > ${vp.width})`,
        ).toBe(false);
        expect(
          health.textLength,
          `${route.name}-${vp.label} rendered text`,
        ).toBeGreaterThan(0);
        expect(
          health.brokenImages,
          `${route.name}-${vp.label} broken images`,
        ).toBe(0);

        const filename = `${route.name}-${vp.label}.png`;
        const outPath = resolve(OUT_DIR, filename);
        await page.screenshot({ path: outPath, fullPage: true });

        const entry: ParityEntry = {
          filename,
          route: route.path,
          viewport: `${vp.width}x${vp.height}`,
          colorScheme: 'light',
          scrollWidth: health.scrollWidth,
          scrollHeight: health.scrollHeight,
          brokenImages: health.brokenImages,
        };

        if (baselineAvailable) {
          const baselinePath = resolve(BASELINE_DIR, filename);
          if (existsSync(baselinePath)) {
            entry.diff = comparePngFiles(baselinePath, outPath);
            expect(entry.diff.actualWidth).toBe(entry.diff.baselineWidth);
          }
        }
        report.push(entry);
      }

      if (vp.label === 'desktop') {
        // Dark mode desktop captures
        await page.emulateMedia({ colorScheme: 'dark' });
        for (const route of DARK_CASES) {
          if (!route.auth) {
            await context.clearCookies();
          } else {
            await context.addCookies([
              { name: 'access_token', value: 'admin', url: WEB_ORIGIN },
            ]);
          }
          await page.goto(route.path);
          await waitForSettled(page);

          const health = await checkLayoutHealth(page, vp.width, vp.height);
          expect(
            health.isDark,
            `${route.name}-dark-desktop should have .dark class`,
          ).toBe(true);
          expect(health.overflowsX).toBe(false);
          expect(health.brokenImages).toBe(0);

          const filename = `${route.name}-dark-desktop.png`;
          const outPath = resolve(OUT_DIR, filename);
          await page.screenshot({ path: outPath, fullPage: true });

          const entry: ParityEntry = {
            filename,
            route: route.path,
            viewport: `${vp.width}x${vp.height}`,
            colorScheme: 'dark',
            scrollWidth: health.scrollWidth,
            scrollHeight: health.scrollHeight,
            brokenImages: health.brokenImages,
          };

          if (baselineAvailable) {
            const baselinePath = resolve(BASELINE_DIR, filename);
            if (existsSync(baselinePath)) {
              entry.diff = comparePngFiles(baselinePath, outPath);
              expect(entry.diff.actualWidth).toBe(entry.diff.baselineWidth);
            }
          }
          report.push(entry);
        }

        // Open sidebar capture on web-home
        await page.emulateMedia({ colorScheme: 'light' });
        await context.clearCookies();
        await page.goto('/');
        await waitForSettled(page);

        const toggle = page.getByRole('button', { name: /buka menu/i });
        await expect(toggle).toBeVisible();
        await toggle.click();
        await page.waitForTimeout(450);

        const sidebarBox = await page
          .locator('[data-slot="sidebar-container"]')
          .first()
          .boundingBox();
        expect(sidebarBox?.width).toBeGreaterThanOrEqual(240);

        const filename = 'web-home-sidebar-open.png';
        const outPath = resolve(OUT_DIR, filename);
        await page.screenshot({ path: outPath });

        const health = await checkLayoutHealth(page, vp.width, vp.height);
        const entry: ParityEntry = {
          filename,
          route: '/',
          viewport: `${vp.width}x${vp.height}`,
          colorScheme: 'light',
          scrollWidth: health.scrollWidth,
          scrollHeight: health.scrollHeight,
          brokenImages: health.brokenImages,
        };
        if (baselineAvailable) {
          const baselinePath = resolve(BASELINE_DIR, filename);
          if (existsSync(baselinePath)) {
            entry.diff = comparePngFiles(baselinePath, outPath);
            expect(entry.diff.actualWidth).toBe(entry.diff.baselineWidth);
          }
        }
        report.push(entry);
      }

      expect(pageErrors).toEqual([]);
      expect(serverErrors).toEqual([]);
      await context.close();
    }

    expect(report).toHaveLength(38);
    writeFileSync(
      resolve(OUT_DIR, 'report.json'),
      JSON.stringify(
        { baselineAvailable, count: report.length, report },
        null,
        2,
      ),
    );
  });
});
