<script lang="ts">
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import AssignmentsBoard from '#lib/features/works/AssignmentsBoard.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';

	const auth = getAuthContext();

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'works.create'),
	);
</script>

<Seo
	title="Tugas"
	description="Daftar tugas kelas dan sinkronisasi Google Classroom XI RPL."
	noindex
/>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Assignments"
		title="Daftar Tugas"
		desc="Daftar tugas internal dan Google Classroom beserta status penyelesaian"
	>
		<XiRplMascot
			pose="study"
			tool="book"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	<AssignmentsBoard />
</div>

{#if canCreate}
	<FloatingActionButton label="Tambah" onclick={() => goto('/works/new')} />
{/if}
