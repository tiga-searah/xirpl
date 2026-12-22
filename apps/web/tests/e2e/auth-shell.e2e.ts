import { expect, test } from '@playwright/test';

test('redirects unauthenticated visit to /login preserving sanitized next', async ({
	page,
}) => {
	await page.goto('/?tab=today');
	await expect(page).toHaveURL(/\/login\?next=%2F%3Ftab%3Dtoday/);
	await expect(page.getByRole('heading', { name: 'XI RPL' })).toBeVisible();
	await expect(
		page.getByRole('link', { name: 'Lanjutkan dengan Google' }),
	).toBeVisible();
	await expect(
		page.getByRole('button', { name: 'Masuk dengan kata sandi' }),
	).toBeVisible();
});

test('renders /login cleanly on mobile viewport without horizontal overflow', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/login');
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth,
	);
	expect(overflow).toBe(false);
});

test('renders OAuth error state from /error?code=NOT_ALLOWED', async ({
	page,
}) => {
	await page.goto('/error?code=NOT_ALLOWED');
	await expect(
		page.getByRole('heading', { name: 'Akun belum terdaftar' }),
	).toBeVisible();
});
