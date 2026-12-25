<script lang="ts">
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import AssignmentFormDialog from '#lib/features/assignments/AssignmentFormDialog.svelte';
	import AssignmentsBoard from '#lib/features/assignments/AssignmentsBoard.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';

	const auth = getAuthContext();

	let createOpen = $state(false);
	let refreshKey = $state(0);

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'assignments.create'),
	);
</script>

<svelte:head>
	<title>Tugas · XI RPL</title>
</svelte:head>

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

	<AssignmentsBoard {refreshKey} />
</div>

{#if canCreate}
	<FloatingActionButton label="Tambah" onclick={() => (createOpen = true)} />
{/if}

<AssignmentFormDialog
	bind:open={createOpen}
	onSaved={() => {
		refreshKey += 1;
	}}
/>
