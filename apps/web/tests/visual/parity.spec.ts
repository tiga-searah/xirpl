import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { comparePngFiles, type PngDiffResult } from './png-compare.ts';

const WEB_ORIGIN = new URL(
  process.env.PW_BASE_URL ||
    `http://127.0.0.1:${process.env.PW_WEB_PORT || '3619'}`,
).origin;

const OUT_DIR = resolve(
  import.meta.dirname,
  '../../test-results/visual-parity',
);
const BASELINE_DIR =
  process.env.BASELINE_DIR ||
  '/home/znenn/.gemini/antigravity-cli/brain/d38b3c79-0b2e-4574-8e12-c5b297843f06/baseline';
const SKIP_BASELINE_DIFF = process.env.SKIP_BASELINE_DIFF === '1';

interface VisualCase {
  name: string;
  path: string;
  /**
   * Note: BASELINE_DIR reflects authenticated views on `auth: true` routes
   * (scratch/mock-api.ts returned authenticated `/me` even without cookies).
   */
  auth: boolean;
  maxDiffPercent: number;
}

const ROUTES: VisualCase[] = [
  { name: 'web-home', path: '/', auth: false, maxDiffPercent: 32 },
  { name: 'web-albums', path: '/albums', auth: false, maxDiffPercent: 32 },
  {
    name: 'web-schedules-subject',
    path: '/schedules/subject',
    auth: false,
    maxDiffPercent: 32,
  },
  {
    name: 'web-schedules-picket',
    path: '/schedules/picket',
    auth: false,
    maxDiffPercent: 8,
  },
  { name: 'web-habit', path: '/habit', auth: true, maxDiffPercent: 15 },
  {
    name: 'web-leaderboard',
    path: '/leaderboard',
    auth: true,
    maxDiffPercent: 8,
  },
  {
    name: 'web-bazzar-orders',
    path: '/bazzar-orders',
    auth: true,
    maxDiffPercent: 8,
  },
  { name: 'web-login', path: '/login', auth: false, maxDiffPercent: 8 },
  {
    name: 'web-error',
    path: '/error?code=NOT_ALLOWED',
    auth: false,
    maxDiffPercent: 8,
  },
  { name: 'admin-home', path: '/admin', auth: true, maxDiffPercent: 8 },
  {
    name: 'admin-habit',
    path: '/admin/habit',
    auth: true,
    maxDiffPercent: 15,
  },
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

function assertBaselineParity(
  filename: string,
  outPath: string,
  maxDiffPercent: number,
): PngDiffResult | undefined {
  if (SKIP_BASELINE_DIFF) return undefined;

  const baselinePath = resolve(BASELINE_DIR, filename);
  expect(
    existsSync(baselinePath),
    `Expected baseline PNG to exist at ${baselinePath}`,
  ).toBe(true);

  const diff = comparePngFiles(baselinePath, outPath);
  expect(
    diff.actualWidth,
    `${filename} width mismatch (${diff.actualWidth} vs ${diff.baselineWidth})`,
  ).toBe(diff.baselineWidth);
  expect(
    diff.heightDelta,
    `${filename} height delta ${diff.heightDelta}px exceeds 24px (${diff.actualHeight} vs ${diff.baselineHeight})`,
  ).toBeLessThanOrEqual(24);
  expect(
    diff.diffPercent,
    `${filename} pixel diff ${diff.diffPercent}% exceeds ${maxDiffPercent}% (RMSE=${diff.rmse})`,
  ).toBeLessThanOrEqual(maxDiffPercent);

  return diff;
}

test.describe('Visual & layout parity matrix (38 views)', () => {
  test('captures all 38 viewports/states and validates layout & baseline parity', async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    mkdirSync(OUT_DIR, { recursive: true });

    const baselineAvailable = existsSync(BASELINE_DIR);
    if (!SKIP_BASELINE_DIFF) {
      expect(
        baselineAvailable,
        `BASELINE_DIR not accessible at ${BASELINE_DIR}. Set SKIP_BASELINE_DIFF=1 only if intentionally running without baseline PNGs.`,
      ).toBe(true);
    }

    const report: ParityEntry[] = [];

    const BASELINE_TIME_ISO = '2026-12-15T10:31:32+07:00';

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      await context.addInitScript((fixedIso: string) => {
        const fixedMs = new Date(fixedIso).getTime();
        const OrigDate = Date;
        class FixedDate extends OrigDate {
          constructor(...args: unknown[]) {
            if (args.length === 0) {
              super(fixedMs);
            } else {
              super(...(args as ConstructorParameters<typeof Date>));
            }
          }
          static now() {
            return fixedMs;
          }
        }
        window.Date = FixedDate as DateConstructor;
      }, BASELINE_TIME_ISO);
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
          health.hasReasonableHeight,
          `${route.name}-${vp.label} reasonable height (${health.scrollHeight})`,
        ).toBe(true);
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

        report.push({
          filename,
          route: route.path,
          viewport: `${vp.width}x${vp.height}`,
          colorScheme: 'light',
          scrollWidth: health.scrollWidth,
          scrollHeight: health.scrollHeight,
          brokenImages: health.brokenImages,
          diff: assertBaselineParity(filename, outPath, route.maxDiffPercent),
        });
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
          expect(health.hasReasonableHeight).toBe(true);
          expect(health.brokenImages).toBe(0);

          const filename = `${route.name}-dark-desktop.png`;
          const outPath = resolve(OUT_DIR, filename);
          await page.screenshot({ path: outPath, fullPage: true });

          report.push({
            filename,
            route: route.path,
            viewport: `${vp.width}x${vp.height}`,
            colorScheme: 'dark',
            scrollWidth: health.scrollWidth,
            scrollHeight: health.scrollHeight,
            brokenImages: health.brokenImages,
            diff: assertBaselineParity(filename, outPath, route.maxDiffPercent),
          });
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
        expect(health.hasReasonableHeight).toBe(true);

        report.push({
          filename,
          route: '/',
          viewport: `${vp.width}x${vp.height}`,
          colorScheme: 'light',
          scrollWidth: health.scrollWidth,
          scrollHeight: health.scrollHeight,
          brokenImages: health.brokenImages,
          diff: assertBaselineParity(filename, outPath, 32),
        });
      }

      expect(pageErrors).toEqual([]);
      expect(serverErrors).toEqual([]);
      await context.close();
    }

    expect(report).toHaveLength(38);
    if (!SKIP_BASELINE_DIFF) {
      expect(report.every((entry) => entry.diff !== undefined)).toBe(true);
    }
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
