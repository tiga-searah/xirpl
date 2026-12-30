<script lang="ts">
	import IconBrandGoogleDrive from '@tabler/icons-svelte-runes/icons/brand-google-drive';
	import IconBrandYoutube from '@tabler/icons-svelte-runes/icons/brand-youtube';
	import IconFileText from '@tabler/icons-svelte-runes/icons/file-text';
	import IconForms from '@tabler/icons-svelte-runes/icons/forms';
	import IconLink from '@tabler/icons-svelte-runes/icons/link';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { unwrapApi } from '#lib/api/envelope.js';
	import type { AssignmentAttachment } from './types.js';

	let {
		attachment,
		fullWidth = false,
	}: {
		attachment: AssignmentAttachment;
		fullWidth?: boolean;
	} = $props();

	let imgFailed = $state(false);
	let faviconFailed = $state(false);
	let previewImage = $state<string | null>(null);
	let previewFavicon = $state<string | null>(null);
	let previewRequested = $state(false);

	let hostname = $derived.by(() => {
		try {
			return new URL(attachment.url).hostname;
		} catch {
			return '';
		}
	});

	let driveThumbnailUrl = $derived.by(() => {
		try {
			const parsed = new URL(attachment.url);
			const host = parsed.hostname.toLowerCase();
			if (host === 'drive.google.com' || host === 'docs.google.com') {
				const pathMatch = /\/d\/([a-zA-Z0-9_-]{10,})/.exec(parsed.pathname);
				const id = pathMatch?.[1] ?? parsed.searchParams.get('id');
				if (id) {
					return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w800`;
				}
			}
		} catch {
			// Ignore malformed URLs.
		}
		return null;
	});

	let driveImgFailed = $state(false);

	let effectiveImage = $derived(
		!imgFailed && attachment.thumbnailUrl
			? attachment.thumbnailUrl
			: !driveImgFailed && driveThumbnailUrl
				? driveThumbnailUrl
				: previewImage,
	);

	let faviconUrl = $derived(
		previewFavicon ??
			(hostname
				? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`
				: ''),
	);

	async function fetchPreview() {
		if (previewRequested) return;
		previewRequested = true;
		try {
			const response = await api.works['link-preview'].get({
				query: { url: attachment.url },
			});
			const data = unwrapApi(response).data;
			if (data.imageUrl) {
				previewImage = data.imageUrl;
			}
			if (data.faviconUrl) {
				previewFavicon = data.faviconUrl;
			}
		} catch {
			// Fall back to icon banner gracefully.
		}
	}

	onMount(() => {
		if (!attachment.thumbnailUrl && !driveThumbnailUrl) {
			void fetchPreview();
		}
	});
</script>

<a
	href={attachment.url}
	target="_blank"
	rel="noreferrer"
	class={`group flex flex-col gap-2 rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${fullWidth ? 'w-full' : 'w-[calc(50%-0.375rem)] sm:w-56'}`}
>
	<div
		class="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/60 transition-colors group-hover:border-brand/50"
	>
		{#if effectiveImage}
			<img
				src={effectiveImage}
				alt={attachment.title}
				loading="lazy"
				referrerpolicy="no-referrer"
				onerror={() => {
					if (attachment.thumbnailUrl && !imgFailed) {
						imgFailed = true;
						if (!driveThumbnailUrl) void fetchPreview();
					} else if (driveThumbnailUrl && !driveImgFailed) {
						driveImgFailed = true;
						void fetchPreview();
					} else {
						previewImage = null;
					}
				}}
				class="size-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
			>
		{:else if attachment.type === 'youtube'}
			<IconBrandYoutube class="size-10 text-red-500/80" stroke={1.6} />
		{:else if attachment.type === 'drive'}
			<IconBrandGoogleDrive
				class="size-10 text-muted-foreground"
				stroke={1.6}
			/>
		{:else if attachment.type === 'form'}
			<IconForms class="size-10 text-muted-foreground" stroke={1.6} />
		{:else if attachment.type === 'file'}
			<IconFileText class="size-10 text-muted-foreground" stroke={1.6} />
		{:else}
			<IconLink class="size-10 text-muted-foreground" stroke={1.6} />
		{/if}
	</div>

	<div class="flex min-w-0 items-center gap-2 px-0.5">
		{#if faviconUrl && !faviconFailed}
			<img
				src={faviconUrl}
				alt=""
				width="16"
				height="16"
				loading="lazy"
				referrerpolicy="no-referrer"
				onerror={() => (faviconFailed = true)}
				class="size-4 shrink-0 rounded-sm object-contain"
			>
		{:else if attachment.type === 'youtube'}
			<IconBrandYoutube class="size-4 shrink-0 text-red-500" stroke={2} />
		{:else if attachment.type === 'drive'}
			<IconBrandGoogleDrive
				class="size-4 shrink-0 text-muted-foreground"
				stroke={2}
			/>
		{:else if attachment.type === 'form'}
			<IconForms class="size-4 shrink-0 text-muted-foreground" stroke={2} />
		{:else if attachment.type === 'file'}
			<IconFileText class="size-4 shrink-0 text-muted-foreground" stroke={2} />
		{:else}
			<IconLink class="size-4 shrink-0 text-muted-foreground" stroke={2} />
		{/if}
		<span
			class="truncate text-sm font-medium text-foreground group-hover:text-brand-ink"
		>
			{attachment.title}
		</span>
	</div>
</a>
