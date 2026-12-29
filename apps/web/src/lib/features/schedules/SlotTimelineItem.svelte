<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { formatShortClock } from '#lib/features/home/schedule-clock.js';
	import { cn } from '#lib/utils/cn.js';
	import type { ScheduleLesson, ScheduleSlot } from './types.js';

	let {
		slot,
		index,
		isActive,
		isPassed,
		countdown,
		matchedLesson,
	}: {
		slot: ScheduleSlot;
		index: number;
		isActive: boolean;
		isPassed: boolean;
		countdown: string | null;
		matchedLesson: ScheduleLesson | null;
	} = $props();
</script>

<div
	class="timeline-item relative pl-12 sm:pl-14 md:pl-20"
	style={`--delay: ${150 + index * 50}ms`}
>
	<div
		class={cn(
			'absolute top-2 left-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border-4 transition-colors sm:left-3 md:left-4 md:h-10 md:w-10',
			isPassed
				? 'border-emerald-200 bg-emerald-500 text-white dark:border-emerald-900'
				: isActive
					? 'border-amber-200 bg-warning text-slate-950 dark:border-amber-900'
					: 'border-border bg-secondary text-muted-foreground',
		)}
		aria-hidden="true"
	>
		{#if isPassed}
			<IconCheck class="h-5 w-5 md:h-6 md:w-6" stroke={3} />
		{:else if isActive}
			<IconClock class="h-5 w-5 md:h-6 md:w-6" stroke={3} />
		{:else}
			<div class="h-2 w-2 rounded-full bg-muted-foreground opacity-60"></div>
		{/if}
	</div>

	{#if slot.slotType === 'break'}
		<div
			class={cn(
				'rounded-3xl border p-4 transition-colors',
				isActive
					? 'border-warning bg-warning-soft dark:bg-amber-400/15'
					: 'border-border bg-secondary',
				isPassed && 'opacity-50',
			)}
		>
			<div
				class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
			>
				<div class="flex items-center gap-4">
					<div
						class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-emerald-100 text-xs font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							width="19"
							height="19"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							class="h-5 w-5 opacity-90"
							aria-hidden="true"
						>
							<path fill="none" d="M6 16h4l-4 4h4M4 4h7l-7 8h7m3-3h6l-6 6h6" />
						</svg>
					</div>
					<div>
						<div class="text-xs font-medium text-muted-foreground tabular-nums">
							{formatShortClock(slot.startTime)} -
							{formatShortClock(slot.endTime)}
						</div>
						<h3 class="text-lg font-semibold text-foreground">{slot.label}</h3>
						{#if slot.note}
							<p class="text-xs text-muted-foreground">{slot.note}</p>
						{/if}
					</div>
				</div>
				{#if isActive}
					<div
						class="elevation-1 flex h-10 shrink-0 items-center gap-2 rounded-full border-transparent bg-warning px-4 text-xs font-medium text-slate-950"
					>
						<span class="h-2 w-2 rounded-full bg-slate-950"></span>
						Saatnya Istirahat
					</div>
				{/if}
			</div>
		</div>
	{:else if slot.slotType === 'activity'}
		<div
			class={cn(
				'rounded-3xl border p-5 transition-colors md:p-6',
				isActive
					? 'border-brand bg-brand-soft/40 dark:bg-brand/15'
					: 'border-border bg-card',
				isPassed && 'opacity-50',
			)}
		>
			<div
				class="mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-start"
			>
				<div class="flex-1">
					<div
						class="mb-1 text-xs font-medium text-muted-foreground tabular-nums"
					>
						{formatShortClock(slot.startTime)} -
						{formatShortClock(slot.endTime)}
					</div>
					<h3 class="font-display mb-2 text-2xl font-semibold text-foreground">
						{slot.label}
					</h3>
					{#if slot.note}
						<p
							class="flex items-center gap-2 font-medium text-muted-foreground"
						>
							<IconUsers class="h-5 w-5 shrink-0" />
							{slot.note}
						</p>
					{/if}
				</div>

				{#if countdown}
					<div
						class="elevation-1 shrink-0 rounded-2xl border-transparent bg-warning p-4 text-slate-950"
					>
						<div class="text-xs font-medium opacity-80">Berakhir Dalam</div>
						<div class="text-xl font-semibold tabular-nums">{countdown}</div>
					</div>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<div
					class="rounded-full border-2 border-border bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground"
				>
					Jam 0
				</div>
				<div
					class="flex items-center gap-2 rounded-full border-2 border-brand/30 bg-brand-soft/60 px-3 py-1.5 text-xs font-medium text-brand-ink dark:bg-brand/20 dark:text-blue-200"
				>
					Kegiatan
				</div>
			</div>
		</div>
	{:else}
		<div
			class={cn(
				'rounded-3xl border p-5 transition-colors md:p-6',
				isActive
					? 'border-brand bg-brand-soft/40 dark:bg-brand/15'
					: 'border-border bg-card',
				isPassed && 'opacity-50',
			)}
		>
			<div
				class="mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-start"
			>
				<div class="flex-1">
					<div
						class="mb-1 text-xs font-medium text-muted-foreground tabular-nums"
					>
						{formatShortClock(slot.startTime)} -
						{formatShortClock(slot.endTime)}
					</div>
					<h3 class="font-display mb-2 text-2xl font-semibold text-foreground">
						{matchedLesson?.subject ?? slot.label}
					</h3>
					{#if matchedLesson?.teacher || slot.note}
						<p
							class="flex items-center gap-2 font-medium text-muted-foreground"
						>
							<IconUsers class="h-5 w-5 shrink-0" />
							{matchedLesson?.teacher?.displayName ?? slot.note}
						</p>
					{/if}
				</div>

				{#if countdown}
					<div
						class="elevation-1 shrink-0 rounded-2xl border-transparent bg-warning p-4 text-slate-950"
					>
						<div class="text-xs font-medium opacity-80">Berakhir Dalam</div>
						<div class="text-xl font-semibold tabular-nums">{countdown}</div>
					</div>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-3">
				{#if slot.periodNumber !== null}
					<div
						class="rounded-full border-2 border-border bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground tabular-nums"
					>
						Jam {slot.periodNumber}
					</div>
				{/if}
				{#if matchedLesson?.room}
					<div
						class="flex items-center gap-1.5 rounded-full border-2 border-brand/30 bg-brand-soft/60 px-3 py-1.5 text-xs font-medium text-brand-ink dark:bg-brand/20 dark:text-blue-200"
					>
						<IconMapPin class="h-4 w-4 shrink-0" />
						{matchedLesson.room}
					</div>
				{:else}
					<div
						class="flex items-center gap-2 rounded-full border-2 border-brand/30 bg-brand-soft/60 px-3 py-1.5 text-xs font-medium text-brand-ink dark:bg-brand/20 dark:text-blue-200"
					>
						Pelajaran
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	@keyframes fade-rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.timeline-item {
		animation: fade-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: var(--delay, 150ms);
	}
</style>
