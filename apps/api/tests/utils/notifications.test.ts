import { describe, expect, test } from 'bun:test';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import {
	buildAnnouncementEmailHtml,
	chunkItems,
	escapeHtml,
	signGoogleServiceAccountJwt,
} from '../../src/lib/utils/notifications';

describe('escapeHtml', () => {
	test('escapes all five HTML-sensitive characters', () => {
		expect(escapeHtml(`<script>alert("x" & 'y')</script>`)).toBe(
			'&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;',
		);
	});
});

describe('chunkItems', () => {
	test('splits empty, exact, and remainder arrays cleanly', () => {
		expect(chunkItems([], 3)).toEqual([]);
		expect(chunkItems([1, 2, 3, 4], 2)).toEqual([
			[1, 2],
			[3, 4],
		]);
		expect(chunkItems([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
	});
});

describe('buildAnnouncementEmailHtml', () => {
	test('escapes unsafe markup, preserves line breaks, and renders optional link', () => {
		const withLink = buildAnnouncementEmailHtml(
			'<b>Quiz</b>',
			'Line 1\n<script>bad()</script>',
			'https://example.com/announcements/1?a=1&b=2',
		);
		expect(withLink).toContain('&lt;b&gt;Quiz&lt;/b&gt;');
		expect(withLink).toContain(
			'Line 1<br />&lt;script&gt;bad()&lt;/script&gt;',
		);
		expect(withLink).toContain(
			'href="https://example.com/announcements/1?a=1&amp;b=2"',
		);
		expect(withLink).not.toContain('<script>');

		const withoutLink = buildAnnouncementEmailHtml('Title', 'Body', null);
		expect(withoutLink).not.toContain('<a ');
	});
});

describe('signGoogleServiceAccountJwt', () => {
	test('produces a verifiable RS256 JWT assertion with env-escaped PEM', () => {
		const { publicKey, privateKey } = generateKeyPairSync('rsa', {
			modulusLength: 2048,
			publicKeyEncoding: { type: 'spki', format: 'pem' },
			privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
		});
		const escapedKey = privateKey.replace(/\n/g, '\\n');
		const jwt = signGoogleServiceAccountJwt(
			'svc@project.iam.gserviceaccount.com',
			escapedKey,
			'https://www.googleapis.com/auth/firebase.messaging',
			1_700_000_000,
		);

		const parts = jwt.split('.');
		expect(parts).toHaveLength(3);
		const [headerB64, payloadB64, signatureB64] = parts as [
			string,
			string,
			string,
		];
		const payload = JSON.parse(
			Buffer.from(payloadB64, 'base64url').toString('utf8'),
		) as { iss: string; scope: string; iat: number; exp: number };
		expect(payload.iss).toBe('svc@project.iam.gserviceaccount.com');
		expect(payload.iat).toBe(1_700_000_000);
		expect(payload.exp).toBe(1_700_003_600);

		const verifier = createVerify('RSA-SHA256');
		verifier.update(`${headerB64}.${payloadB64}`);
		verifier.end();
		expect(
			verifier.verify(publicKey, Buffer.from(signatureB64, 'base64url')),
		).toBe(true);
	});
});
