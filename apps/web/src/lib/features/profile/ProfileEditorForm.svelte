<script lang="ts">
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { toastError } from '#lib/api/error-report.js';
	import { uploadPublicFile } from '#lib/api/upload.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		getBannerStyle,
		getEquippedSlug,
		getFrameRingClass,
		getTitleStyle,
	} from './decorations.js';
	import ProfileBannerPicker from './ProfileBannerPicker.svelte';
	import ProfileColorPicker from './ProfileColorPicker.svelte';
	import ProfileFramePicker from './ProfileFramePicker.svelte';
	import ProfileTitlePicker from './ProfileTitlePicker.svelte';
	import ProfileVisibilitySection from './ProfileVisibilitySection.svelte';
	import type {
		DecorationItem,
		EquippedDecoration,
		UserProfile,
	} from './types.js';

	type VisibilityKey =
		| 'featuredMedals'
		| 'featuredBadges'
		| 'recentlyEarned'
		| 'journals'
		| 'assignments';

	type ProfileVisibilityState = Record<VisibilityKey, boolean>;

	const ALLOWED_IMAGE_TYPES = new Set([
		'image/jpeg',
		'image/png',
		'image/webp',
		'image/gif',
	]);
	const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
	const BIO_MAX_LENGTH = 500;
	const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

	const COLOR_SWATCHES = [
		'#10b981',
		'#0ea5e9',
		'#6366f1',
		'#f59e0b',
		'#f43f5e',
		'#8b5cf6',
		'#14b8a6',
		'#64748b',
	] as const;

	const VISIBILITY_OPTIONS: Array<{
		key: VisibilityKey;
		label: string;
		hint: string;
	}> = [
		{
			key: 'featuredMedals',
			label: 'Pencapaian',
			hint: 'Koleksi pencapaian 3×3 di halaman profil.',
		},
		{
			key: 'featuredBadges',
			label: 'Lencana',
			hint: 'Koleksi lencana di halaman profil.',
		},
		{
			key: 'recentlyEarned',
			label: 'Baru Didapat',
			hint: 'Aktivitas XP dan lencana terbaru.',
		},
		{
			key: 'journals',
			label: 'Jurnal',
			hint: 'Ringkasan skor dan hari sempurna jurnal.',
		},
		{
			key: 'assignments',
			label: 'Tugas',
			hint: 'Ringkasan progres penyelesaian tugas.',
		},
	];

	function readVisibility(
		value: Partial<ProfileVisibilityState> | null | undefined,
	): ProfileVisibilityState {
		return {
			featuredMedals: value?.featuredMedals ?? true,
			featuredBadges: value?.featuredBadges ?? true,
			recentlyEarned: value?.recentlyEarned ?? true,
			journals: value?.journals ?? true,
			assignments: value?.assignments ?? true,
		};
	}

	let {
		profile,
		decorations,
		initialSection = 'profile',
		onSaved,
		onCancel,
	}: {
		profile: UserProfile;
		decorations: DecorationItem[];
		initialSection?: 'profile' | 'avatar' | 'banner' | 'frame';
		onSaved: (updated: {
			profile?: Partial<UserProfile>;
			equippedDecorations?: EquippedDecoration[];
		}) => void;
		onCancel: () => void;
	} = $props();

	let avatarSectionEl = $state<HTMLElement | null>(null);
	let bannerSectionEl = $state<HTMLElement | null>(null);
	let frameSectionEl = $state<HTMLElement | null>(null);
	let avatarFileInputEl = $state<HTMLInputElement | null>(null);
	let bannerFileInputEl = $state<HTMLInputElement | null>(null);

	let initialAvatarUrl = $derived(profile.avatarUrl ?? null);
	let initialBannerUrl = $derived(
		(profile as UserProfile & { bannerUrl?: string | null }).bannerUrl ?? null,
	);
	let initialBannerSlug = $derived(getEquippedSlug(profile, 'banner'));
	let initialFrameSlug = $derived(getEquippedSlug(profile, 'frame'));
	let initialTitleSlug = $derived(getEquippedSlug(profile, 'title'));
	let initialVisibility = $derived(
		readVisibility(
			(
				profile as UserProfile & {
					profileVisibility?: Partial<ProfileVisibilityState> | null;
				}
			).profileVisibility,
		),
	);

	// svelte-ignore state_referenced_locally
	let avatarUrl = $state<string | null>(profile.avatarUrl ?? null);
	// svelte-ignore state_referenced_locally
	let bannerUrl = $state<string | null>(
		(profile as UserProfile & { bannerUrl?: string | null }).bannerUrl ?? null,
	);
	// svelte-ignore state_referenced_locally
	let bio = $state(profile.bio ?? '');
	// svelte-ignore state_referenced_locally
	let profileColor = $state(profile.profileColor ?? '');
	// svelte-ignore state_referenced_locally
	let selectedBannerSlug = $state<string | null>(
		getEquippedSlug(profile, 'banner'),
	);
	// svelte-ignore state_referenced_locally
	let selectedFrameSlug = $state<string | null>(
		getEquippedSlug(profile, 'frame'),
	);
	// svelte-ignore state_referenced_locally
	let selectedTitleSlug = $state<string | null>(
		getEquippedSlug(profile, 'title'),
	);
	// svelte-ignore state_referenced_locally
	let visibility = $state<ProfileVisibilityState>(
		readVisibility(
			(
				profile as UserProfile & {
					profileVisibility?: Partial<ProfileVisibilityState> | null;
				}
			).profileVisibility,
		),
	);

	let uploadingAvatar = $state(false);
	let avatarUploadStage = $state<'idle' | 'compressing' | 'uploading'>('idle');
	let avatarUploadProgress = $state(0);
	let avatarUploadError = $state<string | null>(null);

	let uploadingBanner = $state(false);
	let bannerUploadStage = $state<'idle' | 'compressing' | 'uploading'>('idle');
	let bannerUploadProgress = $state(0);
	let bannerUploadError = $state<string | null>(null);

	let saving = $state(false);
	let formError = $state<string | null>(null);

	let isUploading = $derived(uploadingAvatar || uploadingBanner);

	let ownedBanners = $derived(
		decorations
			.filter((item) => item.type === 'banner' && item.owned)
			.map((item) => ({
				item,
				style: getBannerStyle(item.slug, validProfileColor),
			})),
	);

	let ownedFrames = $derived(
		decorations
			.filter((item) => item.type === 'frame' && item.owned)
			.map((item) => ({
				item,
				ringClass: getFrameRingClass(item.slug),
			})),
	);

	let ownedTitles = $derived(
		decorations
			.filter((item) => item.type === 'title' && item.owned)
			.map((item) => ({
				item,
				style: getTitleStyle(item.slug),
			})),
	);

	let trimmedColor = $derived(profileColor.trim());
	let isColorValid = $derived(
		trimmedColor === '' || HEX_COLOR_PATTERN.test(trimmedColor),
	);
	let validProfileColor = $derived(
		trimmedColor && HEX_COLOR_PATTERN.test(trimmedColor) ? trimmedColor : null,
	);
	let activeBannerPreview = $derived(
		getBannerStyle(selectedBannerSlug, validProfileColor),
	);
	let activeTitlePreview = $derived(
		selectedTitleSlug
			? (ownedTitles.find((entry) => entry.item.slug === selectedTitleSlug) ??
					null)
			: null,
	);

	onMount(() => {
		const target =
			initialSection === 'avatar'
				? avatarSectionEl
				: initialSection === 'banner'
					? bannerSectionEl
					: initialSection === 'frame'
						? frameSectionEl
						: null;
		target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	});

	function validateImageFile(file: File): string | null {
		if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
			return 'Pilih gambar JPG, PNG, WebP, atau GIF.';
		}
		if (file.type === 'image/gif' && file.size > MAX_IMAGE_BYTES) {
			return 'Ukuran gambar maksimal 10 MB.';
		}
		return null;
	}

	async function handleAvatarFileChange(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const file = target.files?.[0];
		target.value = '';
		if (!file) return;

		avatarUploadError = null;
		const validationError = validateImageFile(file);
		if (validationError) {
			avatarUploadError = validationError;
			toast.error(validationError);
			return;
		}

		const previousAvatarUrl = avatarUrl;
		uploadingAvatar = true;
		avatarUploadStage = 'compressing';
		avatarUploadProgress = 0;
		try {
			const uploaded = await uploadPublicFile(file, 'avatar', {
				onStageChange: (nextStage) => {
					avatarUploadStage = nextStage;
				},
				onCompressProgress: (pct) => {
					avatarUploadProgress = pct;
				},
				onProgress: (pct) => {
					avatarUploadProgress = pct;
				},
			});
			const nextUrl = uploaded.publicUrl || uploaded.objectKey;
			if (!nextUrl) {
				throw new Error('Unggahan berhasil tanpa URL gambar.');
			}
			avatarUrl = nextUrl;
			toast.success('Foto profil diunggah. Klik Simpan perubahan.');
		} catch (err) {
			avatarUrl = previousAvatarUrl ?? initialAvatarUrl;
			const msg =
				err instanceof Error ? err.message : 'Gagal mengunggah foto profil.';
			avatarUploadError = msg;
			toastError(err, 'Gagal mengunggah foto profil.');
		} finally {
			uploadingAvatar = false;
			avatarUploadStage = 'idle';
			avatarUploadProgress = 0;
		}
	}

	async function handleBannerFileChange(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const file = target.files?.[0];
		target.value = '';
		if (!file) return;

		bannerUploadError = null;
		const validationError = validateImageFile(file);
		if (validationError) {
			bannerUploadError = validationError;
			toast.error(validationError);
			return;
		}

		const previousBannerUrl = bannerUrl;
		uploadingBanner = true;
		bannerUploadStage = 'compressing';
		bannerUploadProgress = 0;
		try {
			const uploaded = await uploadPublicFile(file, 'banner', {
				onStageChange: (nextStage) => {
					bannerUploadStage = nextStage;
				},
				onCompressProgress: (pct) => {
					bannerUploadProgress = pct;
				},
				onProgress: (pct) => {
					bannerUploadProgress = pct;
				},
			});
			const nextUrl = uploaded.publicUrl || uploaded.objectKey;
			if (!nextUrl) {
				throw new Error('Unggahan berhasil tanpa URL banner.');
			}
			bannerUrl = nextUrl;
			toast.success('Banner berhasil diunggah. Klik Simpan perubahan.');
		} catch (err) {
			bannerUrl = previousBannerUrl ?? initialBannerUrl;
			const msg =
				err instanceof Error ? err.message : 'Gagal mengunggah gambar banner.';
			bannerUploadError = msg;
			toastError(err, 'Gagal mengunggah gambar banner.');
		} finally {
			uploadingBanner = false;
			bannerUploadStage = 'idle';
			bannerUploadProgress = 0;
		}
	}

	function handleRemoveAvatar() {
		avatarUploadError = null;
		avatarUrl = null;
	}

	function handleRemoveBanner() {
		bannerUploadError = null;
		bannerUrl = null;
	}

	function toggleVisibility(key: VisibilityKey) {
		visibility = {
			...visibility,
			[key]: !visibility[key],
		};
	}

	async function applyDecorationChange(
		initialSlug: string | null,
		nextSlug: string | null,
	): Promise<EquippedDecoration[] | undefined> {
		if (initialSlug === nextSlug) return undefined;

		if (nextSlug !== null) {
			const result = unwrapApi(
				await api.gamification
					.decorations({ slug: nextSlug })
					.equip.patch({ isEquipped: true }),
			);
			return result.data.equippedDecorations.map((dec) => ({
				decorationSlug: dec.decorationSlug,
				decorationType: dec.decorationType,
				unlockedAt: dec.unlockedAt,
			}));
		}

		if (initialSlug !== null) {
			const result = unwrapApi(
				await api.gamification
					.decorations({ slug: initialSlug })
					.equip.patch({ isEquipped: false }),
			);
			return result.data.equippedDecorations.map((dec) => ({
				decorationSlug: dec.decorationSlug,
				decorationType: dec.decorationType,
				unlockedAt: dec.unlockedAt,
			}));
		}

		return undefined;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (isUploading || saving) return;

		formError = null;
		if (!isColorValid) {
			formError =
				'Warna profil harus berupa kode hex yang valid seperti #10b981.';
			return;
		}

		const normalizedBio = bio.trim() || null;
		const normalizedColor = trimmedColor ? trimmedColor.toLowerCase() : null;

		const profilePatch: Record<string, unknown> = {};

		if (normalizedBio !== (profile.bio ?? null)) {
			profilePatch.bio = normalizedBio;
		}
		if (avatarUrl !== initialAvatarUrl) {
			profilePatch.avatarUrl = avatarUrl;
		}
		if (bannerUrl !== initialBannerUrl) {
			profilePatch.bannerUrl = bannerUrl;
		}
		if (normalizedColor !== (profile.profileColor ?? null)) {
			profilePatch.profileColor = normalizedColor;
		}

		const visibilityChanged =
			visibility.featuredMedals !== initialVisibility.featuredMedals ||
			visibility.featuredBadges !== initialVisibility.featuredBadges ||
			visibility.recentlyEarned !== initialVisibility.recentlyEarned ||
			visibility.journals !== initialVisibility.journals ||
			visibility.assignments !== initialVisibility.assignments;

		if (visibilityChanged) {
			profilePatch.profileVisibility = { ...visibility };
		}

		saving = true;
		try {
			let updatedProfile: Partial<UserProfile> | undefined;
			if (Object.keys(profilePatch).length > 0) {
				unwrapApi(
					await api.users.me.patch(
						profilePatch as Parameters<typeof api.users.me.patch>[0],
					),
				);
				updatedProfile = profilePatch as Partial<UserProfile>;
			}

			let latestEquipped: EquippedDecoration[] | undefined;
			const bannerResult = await applyDecorationChange(
				initialBannerSlug,
				selectedBannerSlug,
			);
			if (bannerResult) latestEquipped = bannerResult;

			const frameResult = await applyDecorationChange(
				initialFrameSlug,
				selectedFrameSlug,
			);
			if (frameResult) latestEquipped = frameResult;

			const titleResult = await applyDecorationChange(
				initialTitleSlug,
				selectedTitleSlug,
			);
			if (titleResult) latestEquipped = titleResult;

			toast.success('Perubahan profil disimpan.');
			onSaved({
				profile: updatedProfile,
				equippedDecorations: latestEquipped,
			});
		} catch (err) {
			const msg =
				err instanceof ApiError
					? err.message
					: err instanceof Error
						? err.message
						: 'Perubahan profil belum bisa disimpan.';
			formError = msg;
			toastError(err, 'Perubahan profil belum bisa disimpan.');
		} finally {
			saving = false;
		}
	}
</script>

<form
	class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8"
	onsubmit={handleSubmit}
>
	<!-- Kolom kiri: Pratinjau langsung + unggah foto & banner -->
	<div class="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-5">
		<section
			bind:this={avatarSectionEl}
			class="overflow-hidden rounded-2xl border border-border bg-card"
		>
			<div
				class={cn(
					'relative h-28 w-full overflow-hidden sm:h-32',
					!bannerUrl && activeBannerPreview.className,
				)}
				style={!bannerUrl ? activeBannerPreview.inlineStyle : undefined}
			>
				{#if bannerUrl}
					<img
						src={bannerUrl}
						alt="Pratinjau banner profil"
						class="h-full w-full object-cover"
					>
				{:else}
					<div
						class={cn('h-full w-full', activeBannerPreview.patternClass)}
						aria-hidden="true"
					></div>
				{/if}
				<div
					class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-b from-transparent to-card"
					aria-hidden="true"
				></div>
			</div>

			<div class="-mt-11 relative flex flex-col gap-3 px-5 pb-5">
				<UserAvatar
					name={profile.displayName}
					src={avatarUrl}
					color={validProfileColor}
					frameSlug={selectedFrameSlug}
					size="xl"
					class="bg-card shadow-sm"
				/>
				<div class="min-w-0 space-y-1">
					<p
						class="font-display truncate text-lg font-semibold text-foreground"
					>
						{profile.displayName}
					</p>
					<div class="flex flex-wrap items-center gap-2">
						<p class="truncate text-xs text-muted-foreground">
							@{profile.username}
						</p>
						{#if activeTitlePreview}
							<span
								class={cn(
									'rounded-full border px-2 py-0.5 text-xs font-medium leading-tight',
									activeTitlePreview.style?.className ??
										'border-border bg-muted text-foreground',
								)}
							>
								{activeTitlePreview.item.name}
							</span>
						{/if}
					</div>
					{#if bio.trim()}
						<p class="pt-1 text-xs leading-relaxed text-muted-foreground">
							{bio.trim()}
						</p>
					{/if}
				</div>

				<input
					bind:this={avatarFileInputEl}
					id="profile-avatar-upload"
					type="file"
					accept="image/jpeg,image/png,image/webp,image/gif"
					class="sr-only"
					disabled={isUploading || saving}
					onchange={(event) => void handleAvatarFileChange(event)}
				>

				<input
					bind:this={bannerFileInputEl}
					id="profile-banner-upload"
					type="file"
					accept="image/jpeg,image/png,image/webp,image/gif"
					class="sr-only"
					disabled={isUploading || saving}
					onchange={(event) => void handleBannerFileChange(event)}
				>

				<div class="flex flex-col gap-2 border-t border-border/70 pt-4">
					<div class="grid grid-cols-2 gap-2">
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={isUploading || saving}
							onclick={() => avatarFileInputEl?.click()}
						>
							{#if uploadingAvatar}
								<Spinner data-icon="inline-start" />
								{avatarUploadStage === 'compressing'
									? 'Mengompres'
									: 'Mengunggah'}
							{:else}
								<IconUpload data-icon="inline-start" stroke={1.75} />
								Ubah foto
							{/if}
						</Button>

						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={isUploading || saving}
							onclick={() => bannerFileInputEl?.click()}
						>
							{#if uploadingBanner}
								<Spinner data-icon="inline-start" />
								{bannerUploadStage === 'compressing'
									? 'Mengompres'
									: 'Mengunggah'}
							{:else}
								<IconPhoto data-icon="inline-start" stroke={1.75} />
								{bannerUrl ? 'Ganti banner' : 'Unggah banner'}
							{/if}
						</Button>
					</div>

					{#if avatarUrl || bannerUrl}
						<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
							{#if avatarUrl}
								<button
									type="button"
									class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
									disabled={isUploading || saving}
									onclick={handleRemoveAvatar}
								>
									<IconTrash class="size-3.5" stroke={1.75} />
									Hapus foto
								</button>
							{/if}

							{#if bannerUrl}
								<button
									type="button"
									class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
									disabled={isUploading || saving}
									onclick={handleRemoveBanner}
								>
									<IconTrash class="size-3.5" stroke={1.75} />
									Hapus banner
								</button>
							{/if}
						</div>
					{/if}
				</div>

				{#if uploadingAvatar}
					<div class="flex flex-col gap-1">
						<div class="flex items-center justify-between gap-2 text-xs">
							<span class="text-muted-foreground">
								{avatarUploadStage === 'compressing'
									? 'Mengompres gambar...'
									: 'Mengunggah...'}
							</span>
							<span class="font-medium text-muted-foreground tabular-nums">
								{avatarUploadProgress}%
							</span>
						</div>
						<Progress value={avatarUploadProgress} max={100} class="h-2" />
					</div>
				{/if}

				{#if uploadingBanner}
					<div class="flex flex-col gap-1">
						<div class="flex items-center justify-between gap-2 text-xs">
							<span class="text-muted-foreground">
								{bannerUploadStage === 'compressing'
									? 'Mengompres gambar...'
									: 'Mengunggah...'}
							</span>
							<span class="font-medium text-muted-foreground tabular-nums">
								{bannerUploadProgress}%
							</span>
						</div>
						<Progress value={bannerUploadProgress} max={100} class="h-2" />
					</div>
				{/if}

				{#if avatarUploadError}
					<p class="text-xs font-medium text-destructive" role="alert">
						{avatarUploadError}
					</p>
				{/if}

				{#if bannerUploadError}
					<p class="text-xs font-medium text-destructive" role="alert">
						{bannerUploadError}
					</p>
				{/if}

				<p class="text-xs text-muted-foreground">
					JPG, PNG, WebP, GIF maks 10 MB
				</p>
			</div>
		</section>
	</div>

	<!-- Kolom kanan: Form pengaturan profil -->
	<div class="flex flex-col divide-y divide-border lg:col-span-7">
		<!-- Bio -->
		<section class="pb-6">
			<Field.FieldGroup>
				<Field.Field>
					<div class="flex items-center justify-between gap-2">
						<Field.FieldLabel for="profile-bio">Bio</Field.FieldLabel>
						<span
							class="text-xs font-medium text-muted-foreground tabular-nums"
						>
							{bio.length} / {BIO_MAX_LENGTH}
						</span>
					</div>
					<Textarea
						id="profile-bio"
						bind:value={bio}
						maxlength={BIO_MAX_LENGTH}
						rows={3}
						placeholder="Tulis bio singkat"
						disabled={saving}
					/>
				</Field.Field>
			</Field.FieldGroup>
		</section>

		<ProfileBannerPicker
			bind:el={bannerSectionEl}
			{ownedBanners}
			bind:selectedBannerSlug
			{bannerUrl}
			disabled={saving}
		/>

		<ProfileFramePicker
			bind:el={frameSectionEl}
			{ownedFrames}
			bind:selectedFrameSlug
			disabled={saving}
		/>

		<ProfileColorPicker
			swatches={COLOR_SWATCHES}
			bind:profileColor
			{validProfileColor}
			{isColorValid}
			disabled={saving}
		/>

		<ProfileTitlePicker
			{ownedTitles}
			bind:selectedTitleSlug
			disabled={saving}
		/>

		<ProfileVisibilitySection
			options={VISIBILITY_OPTIONS}
			{visibility}
			disabled={saving}
			onToggle={toggleVisibility}
		/>

		<div class="flex flex-col gap-3 pt-6">
			{#if formError}
				<p
					class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
					role="alert"
				>
					{formError}
				</p>
			{/if}

			<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<Button
					type="button"
					variant="outline"
					disabled={saving || isUploading}
					onclick={onCancel}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving || isUploading || !isColorValid}>
					{#if saving}
						<Spinner data-icon="inline-start" />
						Menyimpan
					{:else}
						Simpan perubahan
					{/if}
				</Button>
			</div>
		</div>
	</div>
</form>
