<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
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
		pill="Tugas"
		title="Daftar Tugas"
		desc="Pantau tugas internal dan Google Classroom, tandai selesai untuk klaim XP."
	>
		{#if canCreate}
			<Button onclick={() => (createOpen = true)}>
				<IconPlus data-icon="inline-start" />
				Tambah Tugas
			</Button>
		{/if}
	</PageHero>

	<AssignmentsBoard {refreshKey} />
</div>

<AssignmentFormDialog
	bind:open={createOpen}
	onSaved={() => {
		refreshKey += 1;
	}}
/>
