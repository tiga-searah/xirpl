<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import AnnouncementFormDialog from '#lib/features/announcements/AnnouncementFormDialog.svelte';
	import AnnouncementsFeed from '#lib/features/announcements/AnnouncementsFeed.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';

	const auth = getAuthContext();

	let createOpen = $state(false);
	let refreshKey = $state(0);

	let canCreate = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'announcements.create',
		),
	);
</script>

<svelte:head>
	<title>Pengumuman · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Pengumuman"
		title="Informasi Kelas"
		desc="Pengumuman terbaru, ceklis persiapan pribadi, dan konfirmasi kehadiran kegiatan."
	>
		{#if canCreate}
			<Button onclick={() => (createOpen = true)}>
				<IconPlus data-icon="inline-start" />
				Buat Pengumuman
			</Button>
		{/if}
	</PageHero>

	<AnnouncementsFeed {refreshKey} />
</div>

<AnnouncementFormDialog
	bind:open={createOpen}
	onSaved={() => {
		refreshKey += 1;
	}}
/>
