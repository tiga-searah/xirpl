<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCamera from '@tabler/icons-svelte-runes/icons/camera';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		getBannerStyle,
		getEquippedSlug,
		getTitleStyle,
	} from './decorations.js';
	import type { UserProfile } from './types.js';

	const ROLE_LABELS: Record<string, string> = {
		student: 'Siswa',
		teacher: 'Guru',
		admin: 'Admin',
	};

	let {
		profile,
		isSelf = false,
		onBack,
		backHref,
		onEdit,
		onEditPhoto,
		manageHref,
	}: {
		profile: UserProfile;
		isSelf?: boolean;
		onBack?: () => void;
		backHref?: string;
		onEdit?: () => void;
		onEditPhoto?: () => void;
		manageHref?: string;
	} = $props();

	let bannerSlug = $derived(getEquippedSlug(profile, 'banner'));
	let frameSlug = $derived(getEquippedSlug(profile, 'frame'));
	let titleSlug = $derived(getEquippedSlug(profile, 'title'));

	let bannerUrl = $derived(profile.bannerUrl ?? null);
	let bannerStyle = $derived(getBannerStyle(bannerSlug, profile.profileColor));
	let titleStyle = $derived(getTitleStyle(titleSlug));
	let roleLabel = $derived(ROLE_LABELS[profile.role] ?? profile.role);
	let bioText = $derived(profile.bio?.trim() ?? '');
	let hasBackControl = $derived(Boolean(onBack || backHref));
</script>

<header class="w-full">
	<!-- Banner sampul responsif dengan gradasi halus ke --background -->
	<div
		class={cn(
			'relative h-28 w-full overflow-hidden rounded-none sm:h-36 md:h-44 lg:h-52 xl:h-60',
			!bannerUrl && bannerStyle.className,
		)}
		style={!bannerUrl ? bannerStyle.inlineStyle : undefined}
	>
		{#if bannerUrl}
			<img
				src={bannerUrl}
				alt="Banner profil"
				class="h-full w-full object-cover"
			>
		{:else if bannerStyle.patternClass}
			<div
				class={cn(
					'pointer-events-none absolute inset-0',
					bannerStyle.patternClass,
				)}
				aria-hidden="true"
			></div>
		{/if}

		<!-- Gradasi gelap halus di atas agar tombol kembali terbaca jelas -->
		<div
			class="pointer-events-none absolute inset-x-0 top-0 h-14 bg-linear-to-b from-black/25 via-black/8 to-transparent dark:from-black/40 dark:via-black/15"
			aria-hidden="true"
		></div>

		<!-- Gradasi bawah halus menyatu ke latar halaman -->
		<div
			class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-b from-transparent via-background/40 to-background sm:h-24 md:h-28"
			aria-hidden="true"
		></div>

		{#if hasBackControl}
			<div class="absolute top-4 left-3 z-20 sm:top-6 sm:left-5 lg:left-7">
				{#if onBack}
					<button
						type="button"
						onclick={onBack}
						aria-label="Kembali"
						class={cn(
							'group/back inline-flex size-10 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
							bannerUrl
								? 'text-white'
								: 'text-foreground/90 hover:text-foreground',
						)}
					>
						<IconArrowLeft
							class="size-6 transition-transform duration-200 ease-out group-hover/back:-translate-x-1 sm:size-7"
							stroke={2.25}
						/>
					</button>
				{:else if backHref}
					<a
						href={backHref}
						aria-label="Kembali"
						class={cn(
							'group/back inline-flex size-10 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
							bannerUrl
								? 'text-white'
								: 'text-foreground/90 hover:text-foreground',
						)}
					>
						<IconArrowLeft
							class="size-6 transition-transform duration-200 ease-out group-hover/back:-translate-x-1 sm:size-7"
							stroke={2.25}
						/>
					</a>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Area identitas -->
	<div class="mx-auto w-full max-w-360 px-4 sm:px-6 lg:px-8">
		<!-- Avatar bundar menumpuk banner + tombol edit untuk pemilik -->
		<div class="-mt-12 flex items-end justify-between gap-4 sm:-mt-14">
			<div class="relative inline-block shrink-0">
				<div class="rounded-full bg-background p-1">
					<UserAvatar
						name={profile.displayName}
						src={profile.avatarUrl}
						color={profile.profileColor}
						size="2xl"
						{frameSlug}
					/>
				</div>

				{#if isSelf && onEditPhoto}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									onclick={onEditPhoto}
									aria-label="Ubah foto"
									class="absolute right-1 bottom-1 inline-flex size-8 items-center justify-center rounded-full border-2 border-background bg-foreground text-background shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									<IconCamera class="size-4" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Ubah foto</Tooltip.Content>
					</Tooltip.Root>
				{/if}
			</div>

			{#if (isSelf && onEdit) || manageHref}
				<div class="mb-1 flex shrink-0 items-center gap-2">
					{#if manageHref}
						<Button href={manageHref} variant="outline" size="sm">
							<IconSettings class="size-3.5" />
							<span>Kelola</span>
						</Button>
					{/if}
					{#if isSelf && onEdit}
						<Button variant="outline" size="sm" onclick={onEdit}>
							<IconPencil class="size-3.5" />
							<span>Edit profil</span>
						</Button>
					{/if}
				</div>
			{/if}
		</div>

		<!-- Nama, username, peran/NIS, dan gelar -->
		<div class="mt-3 space-y-1.5">
			<div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
				<h1
					class="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
				>
					{profile.displayName}
				</h1>

				{#if titleStyle}
					<span
						class={cn(
							'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium leading-none',
							titleStyle.className,
						)}
					>
						<IconAward class="size-3" aria-hidden="true" />
						<span>{titleStyle.label}</span>
					</span>
				{/if}
			</div>

			<div
				class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground"
			>
				<span>@{profile.username}</span>
				<span aria-hidden="true" class="text-border">·</span>
				<Badge
					variant="secondary"
					class="h-5 rounded-md px-1.5 text-xs font-medium"
				>
					{roleLabel}
				</Badge>
				{#if profile.nis}
					<span aria-hidden="true" class="text-border">·</span>
					<span class="tabular-nums text-xs">NIS {profile.nis}</span>
				{/if}
			</div>
		</div>

		<!-- Bio -->
		{#if bioText}
			<p
				class="mt-3 max-w-prose whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-foreground/90"
			>
				{bioText}
			</p>
		{:else if isSelf && onEdit}
			<button
				type="button"
				onclick={onEdit}
				class="mt-2.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
			>
				<IconPencil class="size-3.5" />
				<span>Tambah bio</span>
			</button>
		{/if}
	</div>
</header>
