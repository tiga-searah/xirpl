<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
</script>

<div
	role="status"
	class="flex min-h-svh bg-background"
	aria-busy="true"
	aria-label="Memuat ruang kerja"
>
	<aside
		class="border-sidebar-border bg-sidebar hidden w-64 shrink-0 flex-col gap-5 border-r-2 p-4 md:flex"
	>
		<div class="flex items-center gap-2.5 px-1">
			<Skeleton class="size-9 rounded-xl" />
			<div class="flex flex-1 flex-col gap-1.5">
				<Skeleton class="h-4 w-20 rounded-lg" />
				<Skeleton class="h-3 w-28 rounded-lg" />
			</div>
		</div>

		{#each [0, 1, 2] as group (group)}
			<div class="flex flex-col gap-2">
				<Skeleton class="h-3 w-16 rounded-md" />
				{#each [0, 1, 2] as row (row)}
					<Skeleton class="h-10 w-full rounded-xl" />
				{/each}
			</div>
		{/each}
	</aside>

	<div class="flex min-w-0 flex-1 flex-col">
		<header class="bg-card border-border h-15 border-b-2">
			<div
				class="mx-auto flex h-full w-full max-w-360 items-center justify-between gap-2 px-4"
			>
				<div class="flex items-center gap-2">
					<Skeleton class="size-8.5 rounded-lg md:hidden" />
					<Skeleton class="size-7.5 rounded-lg md:hidden" />
					<Skeleton class="h-5 w-16 rounded-lg md:hidden" />
				</div>
				<div class="flex items-center gap-2">
					<Skeleton class="h-8 w-16 rounded-full" />
					<Skeleton class="h-8 w-16 rounded-full" />
					<Skeleton class="size-8.5 rounded-lg" />
					<Skeleton class="size-9 rounded-full" />
				</div>
			</div>
		</header>

		<main
			class="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 pt-5 pb-24 md:pb-8"
		>
			<div class="border-border bg-card rounded-3xl border-2 p-6">
				<div class="flex flex-wrap items-center justify-between gap-4">
					<div class="flex flex-col gap-2">
						<Skeleton class="h-8 w-56 rounded-xl" />
						<Skeleton class="h-4 w-40 rounded-lg" />
					</div>
					<div class="flex gap-2">
						<Skeleton class="h-10 w-28 rounded-xl" />
						<Skeleton class="h-10 w-28 rounded-xl" />
					</div>
				</div>
			</div>

			<div class="grid gap-4 md:grid-cols-2">
				<Card.Root class="gap-4 p-5">
					<Skeleton class="h-6 w-36 rounded-lg" />
					<Skeleton class="h-10 w-full rounded-xl" />
					<Skeleton class="h-8 w-2/3 rounded-lg" />
				</Card.Root>
				<Card.Root class="gap-4 p-5">
					<Skeleton class="h-6 w-40 rounded-lg" />
					<Skeleton class="h-4 w-full rounded-full" />
					<Skeleton class="h-10 w-full rounded-xl" />
				</Card.Root>
			</div>
		</main>
	</div>
</div>

<nav
	aria-hidden="true"
	class="bg-card border-border fixed inset-x-0 bottom-0 z-40 border-t-2 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
>
	<div class="mx-auto grid max-w-lg grid-cols-5 gap-1">
		{#each [0, 1, 2, 3, 4] as slot (slot)}
			<Skeleton class="h-12 w-full rounded-xl" />
		{/each}
	</div>
</nav>
