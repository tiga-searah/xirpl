<script lang="ts">
	import PageHero from '#lib/components/shared/PageHero.svelte';

	const LAST_UPDATED = 'December 31, 2026';
</script>

<svelte:head>
	<title>Privacy Policy | XI RPL</title>
	<meta
		name="description"
		content="Privacy Policy for the XI RPL Class Management System, including Google OAuth and optional Google Classroom read-only data usage."
	>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-8 pb-8">
	<PageHero
		pill="Legal"
		title="Privacy Policy"
		desc={`Last updated: ${LAST_UPDATED}`}
	/>

	<article
		class="prose prose-sm sm:prose-base dark:prose-invert max-w-none space-y-6 text-foreground/90"
	>
		<p class="text-muted-foreground text-sm">
			<strong>Last updated:</strong> {LAST_UPDATED}
		</p>
		<section>
			<h2>1. Overview</h2>
			<p>
				<strong>XI RPL</strong> (maintained by <strong>TigaSearah</strong>) is a
				private Class Management System for students, teachers, and
				administrators of class XI RPL at <strong>SMK N 1 Kandeman</strong>.
				This Privacy Policy explains what data we collect, how we use and
				protect it, and your choices regarding your data.
			</p>
		</section>

		<section>
			<h2>2. Information We Collect</h2>
			<h3>Account &amp; Profile Information</h3>
			<ul>
				<li>
					Pre-provisioned school account details: email address, username,
					display name, student ID (<code>NIS</code>), role (student, teacher,
					or admin), and gender.
				</li>
				<li>
					Optional user-managed profile data: avatar, banner image, bio, accent
					color, equipped profile decorations, and section visibility settings.
				</li>
				<li>
					Optional hashed password (only if you enable password sign-in) and
					optional RFID card UID for classroom attendance check-ins.
				</li>
			</ul>

			<h3>Class Activity Data</h3>
			<ul>
				<li>Daily attendance check-ins, timestamps, and streaks.</li>
				<li>
					Habit journal entries and uploaded proof photos (stored in a private
					object storage bucket accessible only to you and authorized
					teachers/admins via short-lived signed URLs).
				</li>
				<li>
					Internal works/assignments completion status, class treasury payment
					records, announcements and RSVPs, class album media, and gamification
					progress (XP logs, quests, badges, and achievements).
				</li>
				<li>
					Session metadata (IP address, user-agent, and timestamps) to keep you
					signed in and allow you to manage or revoke active devices.
				</li>
			</ul>
		</section>

		<section>
			<h2>3. Google Account &amp; Google Classroom Data</h2>
			<p>
				When you sign in with Google or optionally connect Google Classroom, we
				request only the minimum scopes needed for your role:
			</p>

			<h3>Google Sign-In (Default)</h3>
			<ul>
				<li>
					<code>openid</code>, <code>email</code>, and <code>profile</code>
				</li>
			</ul>
			<p>
				We use these scopes to verify your identity, match your pre-provisioned
				XI RPL account by email address, and optionally set your initial profile
				avatar if you have not uploaded one.
			</p>

			<h3>Google Classroom Sync (Optional, Opt-In)</h3>
			<p>
				Classroom access is <strong>not</strong> requested during normal login.
				You can choose to connect it later from the Works page or Account
				Settings. Depending on your role, we request only read-only scopes:
			</p>
			<ul>
				<li>
					<strong>Students:</strong>
					<code>classroom.courses.readonly</code>,
					<code>classroom.coursework.me.readonly</code>,
					<code>classroom.courseworkmaterials.readonly</code>, and
					<code>classroom.topics.readonly</code>.
				</li>
				<li>
					<strong>Teachers:</strong>
					<code>classroom.courses.readonly</code>,
					<code>classroom.coursework.students.readonly</code>,
					<code>classroom.courseworkmaterials.readonly</code>,
					<code>classroom.topics.readonly</code>, and
					<code>classroom.rosters.readonly</code>.
				</li>
				<li>
					<strong>Admins:</strong> all six read-only Classroom scopes listed
					above.
				</li>
			</ul>
			<p>
				<strong>How Classroom data is handled:</strong>
			</p>
			<ul>
				<li>
					All Google Classroom access is strictly <strong>read-only</strong>.
					Submissions and grading always happen directly on Google Classroom.
				</li>
				<li>
					Classroom coursework, questions, materials, deadlines, and submission
					statuses are <strong>not stored</strong> in our database. They are
					fetched on demand using your token and briefly cached in memory and
					your browser session for performance.
				</li>
				<li>
					For students, completion state changes are reconciled solely to record
					gamification XP entries in <code>xp_logs</code>.
				</li>
			</ul>
		</section>

		<section>
			<h2>4. Google API Services Limited Use Disclosure</h2>
			<p>
				XI RPL&apos;s use and transfer to any other app of information received
				from Google APIs will adhere to the
				<a
					href="https://developers.google.com/terms/api-services-user-data-policy"
					target="_blank"
					rel="noopener noreferrer"
				>
					Google API Services User Data Policy
				</a
				>, including the Limited Use requirements.
			</p>
			<p>
				We do <strong>not</strong> sell Google user data, use it for
				advertising, share it with third-party data brokers, or use it to train
				AI or machine learning models.
			</p>
		</section>

		<section>
			<h2>5. Security &amp; Data Storage</h2>
			<ul>
				<li>
					Google OAuth access and refresh tokens are encrypted at rest using
					<strong>AES-256-GCM</strong>.
				</li>
				<li>
					Session refresh tokens are hashed using HMAC-SHA256 before storage and
					rotated on refresh. Auth cookies use <code>HttpOnly</code> and
					<code>SameSite=Lax</code> (plus <code>Secure</code> in production).
				</li>
				<li>
					Uploaded proof photos are kept in a private RustFS bucket and served
					only via short-lived presigned URLs after authorization checks.
				</li>
				<li>
					Optional email and push notifications (when enabled in settings) are
					delivered through Resend and Firebase Cloud Messaging solely for class
					announcements, reminders, and awards.
				</li>
			</ul>
		</section>

		<section>
			<h2>6. Public vs. Private Information</h2>
			<p>
				Unauthenticated visitors may view only the home overview (schedules,
				duty roster, and album previews), class albums, lesson/duty schedules,
				and the basic class directory (display name, username, role, and class
				position). Student IDs (<code>NIS</code>), emails, attendance logs,
				journals, treasury records, and works are never exposed to guests.
			</p>
		</section>

		<section>
			<h2>7. Retention, Disconnection &amp; Deletion</h2>
			<ul>
				<li>
					<strong>Disconnect Google Classroom:</strong> Visit
					<strong>Settings → Akun &amp; Masuk</strong> and click
					<strong>Putuskan</strong> on Google Classroom to stop syncing
					immediately without affecting Google sign-in.
				</li>
				<li>
					<strong>Unlink Google OAuth:</strong> If password sign-in is enabled,
					you can unlink Google in <strong>Settings → Akun &amp; Masuk</strong>.
					You can also revoke app access anytime from your
					<a
						href="https://myaccount.google.com/permissions"
						target="_blank"
						rel="noopener noreferrer"
					>
						Google Account permissions
					</a
					>.
				</li>
				<li>
					<strong>Account &amp; Data Deletion:</strong> Because accounts are
					managed for class administration, contact your class administrator or
					TigaSearah to request deactivation or permanent deletion of your
					account and associated data.
				</li>
			</ul>
		</section>

		<section>
			<h2>8. Changes &amp; Contact</h2>
			<p>
				We may update this Privacy Policy as XI RPL evolves. Material updates
				will be reflected by updating the &ldquo;Last updated&rdquo; date above.
				For questions, data requests, or privacy concerns, contact us:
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
