<script lang="ts">
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { goto } from '$app/navigation';

	const auth = getAuthContext();

	$effect(() => {
		const username = auth.user?.username;
		if (username) {
			void goto(`/profile/${username}`, { replaceState: true });
		}
	});
</script>

<svelte:head>
	<title>Profil | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<Skeleton class="h-44 w-full rounded-3xl" />
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		<Skeleton class="h-28 w-full rounded-2xl" />
		<Skeleton class="h-28 w-full rounded-2xl" />
		<Skeleton class="h-28 w-full rounded-2xl" />
	</div>
</div>
