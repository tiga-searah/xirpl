<script lang="ts">
	import { fade } from 'svelte/transition';
	import { cn } from '#lib/utils/cn.js';
	import { type DraftLesson, EDITOR_DAYS } from './lesson-editor-utils.js';
	import type { DayOfWeek } from './types.js';

	let {
		selectedDay,
		selectedDayIndex,
		draftByDay,
		dirtyDays,
		maxLessonsPerDay,
		getDayTimeSummary,
		onSelectDay,
	}: {
		selectedDay: DayOfWeek;
		selectedDayIndex: number;
		draftByDay: Record<DayOfWeek, DraftLesson[]>;
		dirtyDays: DayOfWeek[];
		maxLessonsPerDay: number;
		getDayTimeSummary: (day: DayOfWeek) => string;
		onSelectDay: (day: DayOfWeek) => void;
	} = $props();
</script>

<!-- Mobile balanced 5-column segmented day tab bar -->
<div
	role="tablist"
	aria-label="Pilih hari"
	class="relative grid grid-cols-5 rounded-2xl border border-border/60 bg-muted/70 p-1 lg:hidden"
>
	<div aria-hidden="true" class="pointer-events-none absolute inset-1">
		<span
			class="block h-full w-1/5 rounded-xl bg-background shadow-sm ring-1 ring-border/60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
			style:transform={`translateX(${selectedDayIndex * 100}%)`}
		></span>
	</div>
	{#each EDITOR_DAYS as day (day.key)}
		{const active = $derived(day.key === selectedDay)}
		{const count = $derived(draftByDay[day.key]?.length ?? 0)}
		{const isDirty = $derived(dirtyDays.includes(day.key))}
		<button
			type="button"
			role="tab"
			aria-selected={active}
			aria-label={`${day.label}, ${count} sesi${isDirty ? ', belum disimpan' : ''}`}
			onclick={() => onSelectDay(day.key)}
			class={cn(
				'relative z-10 flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-center transition-[color,transform] duration-200 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none',
				active
					? 'text-foreground'
					: 'text-muted-foreground hover:text-foreground',
			)}
		>
			{#if isDirty}
				<span
					aria-hidden="true"
					transition:fade={{ duration: 150 }}
					class="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-amber-500 transition-transform duration-200 motion-reduce:transition-none"
				></span>
			{/if}
			<span class="text-xs leading-none font-medium">{day.shortLabel}</span>
			<span
				class={cn(
					'text-xs leading-none tabular-nums transition-colors duration-200',
					active ? 'text-muted-foreground' : 'text-muted-foreground/75',
				)}
			>
				{count}
			</span>
		</button>
	{/each}
</div>

<!-- Desktop vertical day rail -->
<aside class="hidden lg:block">
	<nav aria-label="Pilih hari" class="relative space-y-1">
		{#each EDITOR_DAYS as day (day.key)}
			{const active = $derived(day.key === selectedDay)}
			{const count = $derived(draftByDay[day.key]?.length ?? 0)}
			{const isDirty = $derived(dirtyDays.includes(day.key))}
			{const loadPct = $derived(Math.round((count / maxLessonsPerDay) * 100))}
			<button
				type="button"
				onclick={() => onSelectDay(day.key)}
				aria-current={active ? 'page' : undefined}
				class={cn(
					'group relative flex w-full cursor-pointer flex-col gap-2 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.99] motion-reduce:transition-none',
					active
						? 'border-border bg-card text-foreground shadow-xs'
						: 'border-transparent bg-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground',
				)}
			>
				<span
					aria-hidden="true"
					class={cn(
						'absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-foreground/80 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
						active ? 'scale-y-100' : 'scale-y-0',
					)}
				></span>
				<div class="flex items-center justify-between gap-2">
					<span class="flex items-center gap-1.5 text-sm font-medium">
						{day.label}
						{#if isDirty}
							<span
								aria-hidden="true"
								transition:fade={{ duration: 150 }}
								class="size-1.5 rounded-full bg-amber-500"
							></span>
							<span class="sr-only">belum disimpan</span>
						{/if}
					</span>
					<span class="text-xs text-muted-foreground tabular-nums">
						{count}
					</span>
				</div>
				<div class="flex items-center gap-2">
					<div class="h-1 flex-1 overflow-hidden rounded-full bg-muted">
						<div
							class={cn(
								'h-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-out motion-reduce:transition-none',
								active
									? 'bg-foreground/75'
									: 'bg-muted-foreground/25 group-hover:bg-muted-foreground/45',
							)}
							style:transform={`scaleX(${count === 0 ? 0 : Math.max(0.08, loadPct / 100)})`}
						></div>
					</div>
					<span class="text-xs text-muted-foreground tabular-nums">
						{getDayTimeSummary(day.key)}
					</span>
				</div>
			</button>
		{/each}
	</nav>
</aside>
