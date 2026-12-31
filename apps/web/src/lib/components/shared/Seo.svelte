<script lang="ts">
	import { page } from '$app/state';

	const SITE_NAME = 'XI RPL';
	const DEFAULT_DESCRIPTION =
		'Portal kelas XI RPL SMK N 1 Kandeman untuk jadwal, album, anggota, presensi, jurnal, kas, dan aktivitas kelas.';
	const DEFAULT_IMAGE = '/og-image.jpg';

	interface Props {
		title?: string;
		description?: string;
		image?: string | null;
		type?: 'website' | 'article' | 'profile';
		noindex?: boolean;
	}

	let {
		title,
		description = DEFAULT_DESCRIPTION,
		image = DEFAULT_IMAGE,
		type = 'website',
		noindex = false,
	}: Props = $props();

	let fullTitle = $derived(
		title
			? title.includes(SITE_NAME)
				? title
				: `${title} | ${SITE_NAME}`
			: `${SITE_NAME} — SMK N 1 Kandeman`,
	);
	let origin = $derived(page.data.origin ?? page.url.origin);
	let canonicalUrl = $derived(`${origin}${page.url.pathname}`);
	let imageUrl = $derived.by(() => {
		const raw = image?.trim() || DEFAULT_IMAGE;
		return /^https?:\/\//i.test(raw) ? raw : `${origin}${raw}`;
	});
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={description}>
	<link rel="canonical" href={canonicalUrl}>
	{#if noindex}
		<meta name="robots" content="noindex, nofollow">
	{/if}

	<meta property="og:type" content={type}>
	<meta property="og:title" content={fullTitle}>
	<meta property="og:description" content={description}>
	<meta property="og:url" content={canonicalUrl}>
	<meta property="og:image" content={imageUrl}>
	<meta property="og:image:width" content="1200">
	<meta property="og:image:height" content="630">

	<meta name="twitter:title" content={fullTitle}>
	<meta name="twitter:description" content={description}>
	<meta name="twitter:image" content={imageUrl}>
</svelte:head>
