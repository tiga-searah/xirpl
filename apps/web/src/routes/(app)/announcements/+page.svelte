<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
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

<Seo
	title="Pengumuman"
	description="Pengumuman terbaru, daftar ceklis, dan RSVP kelas XI RPL."
	noindex
/>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Announcements"
		title="Informasi Kelas"
		desc="Pengumuman kelas, ceklis persiapan pribadi, dan konfirmasi kehadiran"
	>
		<XiRplMascot
			pose="idea"
			tool="megaphone"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if canCreate}
		<div class="hidden justify-end md:flex">
			<Button onclick={() => (createOpen = true)}>
				<IconPlus data-icon="inline-start" stroke={1.75} />
				Tambah
			</Button>
		</div>
	{/if}

	<AnnouncementsFeed {refreshKey} />
</div>

{#if canCreate}
	<FloatingActionButton label="Tambah" onclick={() => (createOpen = true)} />
{/if}

<AnnouncementFormDialog
	bind:open={createOpen}
	onSaved={() => {
		refreshKey += 1;
	}}
/>
