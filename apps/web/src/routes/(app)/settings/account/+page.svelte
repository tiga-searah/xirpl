<script lang="ts">
	import IconBrandGoogle from '@tabler/icons-svelte-runes/icons/brand-google';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import IconKey from '@tabler/icons-svelte-runes/icons/key';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { API_BASE_URL, api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import GoogleClassroomIcon from '#lib/components/shared/GoogleClassroomIcon.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import ActiveSessionsList, {
		type SessionRow,
	} from '#lib/features/account/ActiveSessionsList.svelte';
	import type { ClassroomFeedData } from '#lib/features/works/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';

	const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,32}$/;

	interface AccountStatus {
		hasPassword: boolean;
		googleLinked: boolean;
		classroomConnected: boolean;
	}

	const auth = getAuthContext();

	let loading = $state(true);
	let error = $state<string | null>(null);
	let account = $state<AccountStatus | null>(null);
	let classroomFeed = $state<ClassroomFeedData | null>(null);

	let username = $state('');
	let savingUsername = $state(false);
	let usernameError = $state<string | null>(null);

	let showPasswordForm = $state(false);
	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let savingPassword = $state(false);
	let passwordError = $state<string | null>(null);
	let disablingPassword = $state(false);
	let unlinkingGoogle = $state(false);
	let disconnectingClassroom = $state(false);
	let sessions = $state<SessionRow[]>([]);
	let sessionsLoading = $state(true);
	let sessionsError = $state<string | null>(null);
	let revokingSessionId = $state<string | null>(null);

	let googleConnectUrl = `${API_BASE_URL}/auth/google?redirect_to=${encodeURIComponent('/settings/account')}`;
	let classroomConnectUrl = `${API_BASE_URL}/auth/google?classroom=true&redirect_to=${encodeURIComponent('/settings/account')}`;

	let trimmedUsername = $derived(username.trim().toLowerCase());
	let isUsernameDirty = $derived(
		Boolean(auth.user && trimmedUsername !== auth.user.username.toLowerCase()),
	);
	let isUsernameValid = $derived(
		USERNAME_PATTERN.test(trimmedUsername) && trimmedUsername !== 'me',
	);

	async function loadAccount() {
		loading = true;
		error = null;
		try {
			const [accountRes, classroomRes] = await Promise.all([
				api.auth.account.get(),
				api.works.classroom.get({ query: {} }),
			]);
			account = unwrapApi(accountRes).data;
			classroomFeed = unwrapApi(classroomRes).data as ClassroomFeedData;
			if (auth.user) {
				username = auth.user.username;
			}
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Pengaturan akun belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function handleSaveUsername(event: SubmitEvent) {
		event.preventDefault();
		if (savingUsername || !isUsernameDirty) return;

		usernameError = null;
		if (!isUsernameValid) {
			usernameError =
				'Username 3-32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).';
			return;
		}

		savingUsername = true;
		try {
			unwrapApi(await api.users.me.patch({ username: trimmedUsername }));
			await auth.load({ force: true });
			username = auth.user?.username ?? trimmedUsername;
			toast.success('Username berhasil diperbarui.');
		} catch (err) {
			const msg =
				err instanceof ApiError ? err.message : 'Gagal memperbarui username.';
			usernameError = msg;
			toast.error(msg);
		} finally {
			savingUsername = false;
		}
	}

	function resetPasswordForm() {
		currentPassword = '';
		newPassword = '';
		confirmPassword = '';
		passwordError = null;
		showPasswordForm = false;
	}

	async function handleSavePassword(event: SubmitEvent) {
		event.preventDefault();
		if (savingPassword || !account) return;

		passwordError = null;
		if (newPassword.length < 8) {
			passwordError = 'Kata sandi minimal 8 karakter.';
			return;
		}
		if (newPassword !== confirmPassword) {
			passwordError = 'Konfirmasi kata sandi tidak cocok.';
			return;
		}
		if (account.hasPassword && !currentPassword) {
			passwordError = 'Kata sandi saat ini wajib diisi.';
			return;
		}

		savingPassword = true;
		try {
			const result = unwrapApi(
				await api.auth.account.password.patch({
					...(account.hasPassword ? { currentPassword } : {}),
					newPassword,
				}),
			);
			account = result.data;
			resetPasswordForm();
			toast.success('Kata sandi berhasil disimpan.');
		} catch (err) {
			const msg =
				err instanceof ApiError ? err.message : 'Gagal menyimpan kata sandi.';
			passwordError = msg;
			toast.error(msg);
		} finally {
			savingPassword = false;
		}
	}

	async function handleDisablePassword() {
		if (disablingPassword || !account) return;
		disablingPassword = true;
		try {
			const result = unwrapApi(await api.auth.account.password.delete());
			account = result.data;
			resetPasswordForm();
			toast.success('Masuk dengan kata sandi dinonaktifkan.');
		} catch (err) {
			const msg =
				err instanceof ApiError
					? err.message
					: 'Gagal menonaktifkan kata sandi.';
			toast.error(msg);
		} finally {
			disablingPassword = false;
		}
	}

	async function handleUnlinkGoogle() {
		if (unlinkingGoogle || !account) return;
		unlinkingGoogle = true;
		try {
			const result = unwrapApi(await api.auth.account.google.delete());
			account = result.data;
			classroomFeed = null;
			toast.success('Akun Google diputuskan.');
		} catch (err) {
			const msg =
				err instanceof ApiError ? err.message : 'Gagal memutuskan akun Google.';
			toast.error(msg);
		} finally {
			unlinkingGoogle = false;
		}
	}

	async function handleDisconnectClassroom() {
		if (disconnectingClassroom || !account) return;
		disconnectingClassroom = true;
		try {
			const result = unwrapApi(await api.auth.account.classroom.delete());
			account = result.data;
			classroomFeed = null;
			toast.success('Koneksi Google Classroom diputuskan.');
		} catch (err) {
			const msg =
				err instanceof ApiError
					? err.message
					: 'Gagal memutuskan Google Classroom.';
			toast.error(msg);
		} finally {
			disconnectingClassroom = false;
		}
	}

	async function loadSessions() {
		sessionsLoading = true;
		sessionsError = null;
		try {
			const res = await api.auth.sessions.get();
			sessions = unwrapApi(res).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			sessionsError =
				err instanceof ApiError ? err.message : 'Sesi aktif belum bisa dimuat.';
		} finally {
			sessionsLoading = false;
		}
	}

	async function handleRevokeSession(sessionId: string) {
		if (revokingSessionId) return;
		revokingSessionId = sessionId;
		try {
			unwrapApi(await api.auth.sessions({ id: sessionId }).delete());
			sessions = sessions.filter((item) => item.id !== sessionId);
			toast.success('Sesi berhasil dicabut.');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal mencabut sesi.',
			);
		} finally {
			revokingSessionId = null;
		}
	}

	onMount(() => {
		if (auth.user) username = auth.user.username;
		void loadAccount();
		void loadSessions();
	});
</script>

<Seo
	title="Akun & Masuk"
	description="Kelola username, kata sandi, tautan Google, dan sinkronisasi Classroom."
	noindex
/>

<div class="flex flex-col gap-6 pb-8">
	<PageHero
		pill="Account"
		title="Akun & Masuk"
		desc="Kelola username, metode masuk, dan koneksi Google Classroom"
	>
		<XiRplMascot
			pose="cool"
			tool="gear"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={loadAccount}>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && !account}
		<div class="flex flex-col gap-4">
			<Skeleton class="h-36 w-full rounded-2xl" />
			<Skeleton class="h-52 w-full rounded-2xl" />
			<Skeleton class="h-36 w-full rounded-2xl" />
		</div>
	{:else if account}
		<!-- Username -->
		<Card.Root>
			<Card.Header>
				<Card.Title>Username</Card.Title>
				<Card.Description>
					Dipakai untuk URL profil dan masuk dengan kata sandi.
				</Card.Description>
			</Card.Header>
			<Card.Content>
				<form
					class="flex flex-col gap-3 sm:flex-row sm:items-start"
					onsubmit={handleSaveUsername}
				>
					<div class="min-w-0 flex-1 space-y-1.5">
						<Input
							id="account-username"
							bind:value={username}
							placeholder="username"
							autocomplete="username"
							disabled={savingUsername}
							aria-invalid={Boolean(usernameError)}
						/>
						{#if usernameError}
							<p class="text-xs font-medium text-destructive" role="alert">
								{usernameError}
							</p>
						{:else}
							<p class="text-xs text-muted-foreground">
								3-32 karakter: huruf, angka, titik (.), garis bawah (_), atau
								tanda hubung (-).
							</p>
						{/if}
					</div>
					<Button
						type="submit"
						disabled={savingUsername || !isUsernameDirty || !isUsernameValid}
						class="shrink-0"
					>
						{#if savingUsername}
							<Spinner data-icon="inline-start" />
							Menyimpan
						{:else}
							Simpan
						{/if}
					</Button>
				</form>
			</Card.Content>
		</Card.Root>

		<!-- Metode masuk -->
		<Card.Root>
			<Card.Header>
				<Card.Title>Metode masuk</Card.Title>
				<Card.Description>
					Minimal satu metode masuk harus aktif agar akun tetap bisa diakses.
				</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-col divide-y divide-border p-0">
				<!-- Kata sandi -->
				<div class="flex flex-col gap-4 px-6 py-4">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div class="flex min-w-0 items-center gap-3">
							<span
								class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
							>
								<IconKey class="size-5" stroke={1.75} aria-hidden="true" />
							</span>
							<div class="min-w-0">
								<div class="flex flex-wrap items-center gap-2">
									<p class="text-sm font-semibold text-foreground">
										Kata sandi
									</p>
									<Badge
										variant={account.hasPassword ? 'default' : 'secondary'}
									>
										{account.hasPassword ? 'Aktif' : 'Nonaktif'}
									</Badge>
								</div>
								<p class="text-xs text-muted-foreground">
									{account.hasPassword
										? 'Kamu bisa masuk dengan username/email dan kata sandi.'
										: 'Belum diatur. Opsional jika kamu selalu masuk dengan Google.'}
								</p>
							</div>
						</div>

						<div class="flex shrink-0 flex-wrap items-center gap-2">
							<Button
								variant="outline"
								size="sm"
								onclick={() => (showPasswordForm = !showPasswordForm)}
							>
								{showPasswordForm
									? 'Batal'
									: account.hasPassword
										? 'Ubah'
										: 'Aktifkan'}
							</Button>
							{#if account.hasPassword}
								<Button
									variant="ghost"
									size="sm"
									class="text-destructive hover:text-destructive"
									disabled={disablingPassword || !account.googleLinked}
									onclick={handleDisablePassword}
								>
									{#if disablingPassword}
										<Spinner data-icon="inline-start" />
									{/if}
									Nonaktifkan
								</Button>
							{/if}
						</div>
					</div>

					{#if account.hasPassword && !account.googleLinked}
						<p class="text-xs text-muted-foreground">
							Hubungkan Google terlebih dahulu untuk menonaktifkan kata sandi.
						</p>
					{/if}

					{#if showPasswordForm}
						<form
							class="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4"
							onsubmit={handleSavePassword}
						>
							<Field.FieldGroup>
								{#if account.hasPassword}
									<Field.Field>
										<Field.FieldLabel for="current-password">
											Kata sandi saat ini
										</Field.FieldLabel>
										<Input
											id="current-password"
											type="password"
											bind:value={currentPassword}
											autocomplete="current-password"
											disabled={savingPassword}
										/>
									</Field.Field>
								{/if}
								<Field.Field>
									<Field.FieldLabel for="new-password">
										Kata sandi baru
									</Field.FieldLabel>
									<Input
										id="new-password"
										type="password"
										bind:value={newPassword}
										autocomplete="new-password"
										placeholder="Minimal 8 karakter"
										disabled={savingPassword}
									/>
								</Field.Field>
								<Field.Field>
									<Field.FieldLabel for="confirm-password">
										Konfirmasi kata sandi baru
									</Field.FieldLabel>
									<Input
										id="confirm-password"
										type="password"
										bind:value={confirmPassword}
										autocomplete="new-password"
										disabled={savingPassword}
									/>
								</Field.Field>
							</Field.FieldGroup>

							{#if passwordError}
								<p class="text-xs font-medium text-destructive" role="alert">
									{passwordError}
								</p>
							{/if}

							<div class="flex justify-end gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={savingPassword}
									onclick={resetPasswordForm}
								>
									Batal
								</Button>
								<Button type="submit" size="sm" disabled={savingPassword}>
									{#if savingPassword}
										<Spinner data-icon="inline-start" />
										Menyimpan
									{:else}
										Simpan kata sandi
									{/if}
								</Button>
							</div>
						</form>
					{/if}
				</div>

				<!-- Google OAuth -->
				<div
					class="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
				>
					<div class="flex min-w-0 items-center gap-3">
						<span
							class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
						>
							<IconBrandGoogle
								class="size-5"
								stroke={1.75}
								aria-hidden="true"
							/>
						</span>
						<div class="min-w-0">
							<div class="flex flex-wrap items-center gap-2">
								<p class="text-sm font-semibold text-foreground">
									Google OAuth
								</p>
								<Badge variant={account.googleLinked ? 'default' : 'secondary'}>
									{account.googleLinked ? 'Terhubung' : 'Belum terhubung'}
								</Badge>
							</div>
							<p class="text-xs text-muted-foreground">
								Masuk cepat menggunakan akun Google kelasmu.
							</p>
							{#if account.googleLinked && !account.hasPassword}
								<p class="mt-0.5 text-xs text-muted-foreground">
									Aktifkan kata sandi terlebih dahulu untuk memutuskan Google.
								</p>
							{/if}
						</div>
					</div>

					<div class="flex shrink-0 items-center gap-2">
						{#if account.googleLinked}
							<Button
								variant="ghost"
								size="sm"
								class="text-destructive hover:text-destructive"
								disabled={unlinkingGoogle || !account.hasPassword}
								onclick={handleUnlinkGoogle}
							>
								{#if unlinkingGoogle}
									<Spinner data-icon="inline-start" />
								{/if}
								Putuskan
							</Button>
						{:else}
							<Button href={googleConnectUrl} variant="outline" size="sm">
								Hubungkan
							</Button>
						{/if}
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<!-- Google Classroom -->
		<Card.Root>
			<Card.Content class="flex flex-col gap-3 py-5">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div class="flex min-w-0 items-center gap-3">
						<span
							class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted"
						>
							<GoogleClassroomIcon class="size-5" />
						</span>
						<div class="min-w-0">
							<div class="flex flex-wrap items-center gap-2">
								<p class="text-sm font-semibold text-foreground">
									Google Classroom
								</p>
								<Badge
									variant={classroomFeed?.status === 'ok'
										? 'default'
										: 'secondary'}
								>
									{#if classroomFeed?.status === 'not_enrolled'}
										Kelas Tidak Ditemukan
									{:else if account.classroomConnected}
										Terhubung
									{:else}
										Belum terhubung
									{/if}
								</Badge>
							</div>
							<p class="text-xs text-muted-foreground">
								{#if classroomFeed?.status === 'not_enrolled'}
									Kamu belum bergabung ke kelas Google Classroom ini.
								{:else if account.classroomConnected}
									Tugas dari Google Classroom akan tampil di halaman Tugas.
								{:else}
									Hubungkan dengan Classroom untuk melihat tugas-tugasnya di
									sini.
								{/if}
							</p>
						</div>
					</div>

					<div class="flex shrink-0 flex-wrap items-center gap-2">
						{#if classroomFeed?.status === 'not_enrolled' &&
							classroomFeed.joinUrl &&
							auth.user?.role === 'student'}
							<Button
								href={classroomFeed.joinUrl}
								target="_blank"
								rel="noopener noreferrer"
								size="sm"
							>
								Gabung kelas
								<IconExternalLink data-icon="inline-end" stroke={1.75} />
							</Button>
						{/if}
						{#if account.classroomConnected}
							<Button
								variant="ghost"
								size="sm"
								class="text-destructive hover:text-destructive"
								disabled={disconnectingClassroom}
								onclick={handleDisconnectClassroom}
							>
								{#if disconnectingClassroom}
									<Spinner data-icon="inline-start" />
								{/if}
								Putuskan
							</Button>
						{:else}
							<Button href={classroomConnectUrl} size="sm">Hubungkan</Button>
						{/if}
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<!-- Sesi Aktif -->
		<Card.Root>
			<Card.Header>
				<Card.Title>Sesi aktif</Card.Title>
				<Card.Description>
					Perangkat yang sedang masuk ke akunmu. Cabut sesi jika kamu tidak
					mengenalinya.
				</Card.Description>
			</Card.Header>
			<Card.Content>
				<ActiveSessionsList
					{sessions}
					loading={sessionsLoading}
					error={sessionsError}
					busyId={revokingSessionId}
					onRevoke={(id) => void handleRevokeSession(id)}
					onRetry={() => void loadSessions()}
				/>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
