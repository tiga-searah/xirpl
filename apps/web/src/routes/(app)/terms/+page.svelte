<script lang="ts">
	import PageHero from '#lib/components/shared/PageHero.svelte';

	const LAST_UPDATED = 'December 31, 2026';
</script>

<svelte:head>
	<title>Terms of Service | XI RPL</title>
	<meta
		name="description"
		content="Terms of Service for using the XI RPL Class Management System."
	>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-8 pb-8">
	<PageHero
		pill="Legal"
		title="Terms of Service"
		desc={`Last updated: ${LAST_UPDATED}`}
	/>

	<article
		class="prose prose-sm sm:prose-base dark:prose-invert max-w-none space-y-6 text-foreground/90"
	>
		<p class="text-muted-foreground text-sm">
			<strong>Last updated:</strong> {LAST_UPDATED}
		</p>
		<section>
			<h2>1. Acceptance of Terms</h2>
			<p>
				By accessing or using <strong>XI RPL</strong> (the Class Management
				System for class XI RPL at <strong>SMK N 1 Kandeman</strong>, maintained
				by <strong>TigaSearah</strong>), you agree to these Terms of Service and
				our <a href="/privacy">Privacy Policy</a>.
			</p>
		</section>

		<section>
			<h2>2. Eligibility &amp; Accounts</h2>
			<ul>
				<li>
					XI RPL is intended solely for authorized students, teachers, and
					administrators of class XI RPL.
				</li>
				<li>
					Authenticated accounts are pre-provisioned by class administrators.
					You are responsible for keeping your password, Google account, and
					active sessions secure.
				</li>
				<li>
					Do not share your account or attempt to access another user&apos;s
					account, private journal proofs, or admin tools.
				</li>
			</ul>
		</section>

		<section>
			<h2>3. Acceptable Use</h2>
			<p>When using XI RPL, you agree to:</p>
			<ul>
				<li>
					Submit accurate and honest attendance check-ins, habit journal logs,
					and proof images.
				</li>
				<li>
					Upload only appropriate content (avatars, banners, and class album
					media) that respects classmates, teachers, and school rules.
				</li>
				<li>
					Avoid disrupting the service, scraping private endpoints, abusing
					upload limits, or attempting to bypass permissions or rate limits.
				</li>
			</ul>
		</section>

		<section>
			<h2>4. Google Classroom Integration</h2>
			<p>
				Connecting Google Classroom is optional and strictly read-only. XI RPL
				displays coursework, materials, deadlines, and submission status as a
				convenience layer. Official assignment submissions, grading, and class
				comments remain governed by Google Classroom and your teacher&apos;s
				instructions. We are not responsible for delays, outages, or permission
				changes on Google&apos;s services.
			</p>
		</section>

		<section>
			<h2>5. User Content &amp; Moderation</h2>
			<p>
				You retain ownership of content you upload (such as profile media, album
				photos, and journal proofs). By uploading to shared class features like
				Albums or Announcements, you grant class members permission to view that
				content within the platform. Teachers and administrators may remove
				content that violates school policies or these Terms.
			</p>
		</section>

		<section>
			<h2>6. Gamification &amp; Class Records</h2>
			<p>
				XP, streaks, quests, badges, and leaderboards are provided to encourage
				positive class participation and have no monetary value. Administrators
				may adjust or reset gamification points when correcting bugs or abuse.
				Official school grades and financial records are verified by your
				homeroom teacher or class treasurer.
			</p>
		</section>

		<section>
			<h2>7. Availability &amp; Disclaimer</h2>
			<p>
				XI RPL is provided on an &ldquo;as is&rdquo; and &ldquo;as
				available&rdquo; basis for educational and class-organization purposes.
				While we strive to keep the service reliable and secure, we do not
				guarantee uninterrupted availability or error-free operation.
			</p>
		</section>

		<section>
			<h2>8. Suspension &amp; Termination</h2>
			<p>
				Administrators may suspend or deactivate accounts that violate these
				Terms or when a student or teacher leaves the class. You may disconnect
				Google Classroom or revoke active sessions at any time in Settings.
			</p>
		</section>

		<section>
			<h2>9. Changes &amp; Contact</h2>
			<p>
				We may update these Terms from time to time; continued use after an
				update constitutes acceptance of the revised Terms. For questions or
				support, contact us:
			</p>
			<ul>
				<li>
					<strong>Maintainer (TigaSearah):</strong>
					<a href="mailto:trio.searah@gmail.com">trio.searah@gmail.com</a>
				</li>
				<li>
					<strong>Project Leader:</strong>
					<a href="mailto:aryadwiputra193@gmail.com">
						aryadwiputra193@gmail.com
					</a>
				</li>
				<li>
					<strong>Repository:</strong>
					<a
						href="https://github.com/tiga-searah/xirpl"
						target="_blank"
						rel="noopener noreferrer"
					>
						github.com/tiga-searah/xirpl
					</a>
				</li>
			</ul>
		</section>
	</article>
</div>
