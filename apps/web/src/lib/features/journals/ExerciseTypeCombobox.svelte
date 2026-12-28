<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconFlame from '@tabler/icons-svelte-runes/icons/flame';
	import { cubicIn, cubicOut } from 'svelte/easing';
	import type { TransitionConfig } from 'svelte/transition';
	import { cn } from '#lib/utils/cn.js';
	import {
		clampIntensityForSport,
		type ExerciseIntensity,
		getAllowedIntensities,
		INTENSITY_LABELS,
		INTENSITY_ORDER,
		SPORT_PRESETS,
	} from './sport-presets.js';

	let {
		id,
		sport = $bindable(''),
		intensity = $bindable<ExerciseIntensity>('medium'),
		disabled = false,
		onChange,
	}: {
		id?: string;
		sport?: string;
		intensity?: ExerciseIntensity;
		disabled?: boolean;
		onChange?: () => void;
	} = $props();

	let open = $state(false);
	let highlightedIndex = $state(-1);
	let containerEl = $state<HTMLDivElement | null>(null);
	let inputEl = $state<HTMLInputElement | null>(null);
	let listEl = $state<HTMLDivElement | null>(null);
	let sliderEl = $state<HTMLFieldSetElement | null>(null);
	let isSlidingIntensity = $state(false);
	let dragPercent = $state<number | null>(null);

	let listboxId = $derived(id ? `${id}-listbox` : 'exercise-type-listbox');

	let trimmedSport = $derived(sport.trim());
	let normalizedSport = $derived(trimmedSport.toLowerCase());

	let filteredPresets = $derived(
		normalizedSport
			? SPORT_PRESETS.filter((item) =>
					item.name.toLowerCase().includes(normalizedSport),
				)
			: SPORT_PRESETS,
	);

	let hasExactMatch = $derived(
		normalizedSport.length > 0 &&
			SPORT_PRESETS.some((item) => item.name.toLowerCase() === normalizedSport),
	);

	let allowedIntensities = $derived(getAllowedIntensities(sport));
	let activeIntensityIndex = $derived(
		Math.max(0, INTENSITY_ORDER.indexOf(intensity)),
	);

	let intensityFillWidth = $derived(
		dragPercent !== null
			? `${dragPercent}%`
			: activeIntensityIndex === 0
				? '33.333%'
				: activeIntensityIndex === 1
					? '66.666%'
					: '100%',
	);

	let intensityBarStyle = $derived(
		activeIntensityIndex === 0
			? 'background: linear-gradient(90deg, #38bdf8 0%, #0ea5e9 100%);'
			: activeIntensityIndex === 1
				? 'background: linear-gradient(90deg, #34d399 0%, #f59e0b 100%);'
				: 'background: linear-gradient(90deg, #f59e0b 0%, #ef4444 100%);',
	);

	function popoverPanel(
		_node: Element,
		params: { duration: number; easing: (t: number) => number },
	): TransitionConfig {
		return {
			duration: params.duration,
			easing: params.easing,
			css: (t) =>
				`opacity: ${t}; transform: translateY(${(1 - t) * -6}px) scale(${0.96 + t * 0.04});`,
		};
	}

	function pickSport(nextSport: string) {
		sport = nextSport;
		intensity = clampIntensityForSport(nextSport, intensity);
		onChange?.();
	}

	function pickIntensity(next: ExerciseIntensity) {
		if (!allowedIntensities.includes(next)) return;
		intensity = next;
		onChange?.();
	}

	function stepIntensity(dir: -1 | 1) {
		const idx = INTENSITY_ORDER.indexOf(intensity);
		for (
			let nextIdx = idx + dir;
			nextIdx >= 0 && nextIdx < INTENSITY_ORDER.length;
			nextIdx += dir
		) {
			const candidate = INTENSITY_ORDER[nextIdx];
			if (candidate && allowedIntensities.includes(candidate)) {
				pickIntensity(candidate);
				return;
			}
		}
	}

	function updateIntensityFromPointer(clientX: number) {
		if (!sliderEl || allowedIntensities.length === 0) return;
		const rect = sliderEl.getBoundingClientRect();
		if (rect.width <= 0) return;

		const allowedIndices = allowedIntensities.map((level) =>
			INTENSITY_ORDER.indexOf(level),
		);
		const minAllowedIdx = Math.min(...allowedIndices);
		const maxAllowedIdx = Math.max(...allowedIndices);
		const minPct = (minAllowedIdx + 1) * (100 / 3);
		const maxPct = (maxAllowedIdx + 1) * (100 / 3);

		const rawPct = ((clientX - rect.left) / rect.width) * 100;
		dragPercent = Math.max(minPct, Math.min(maxPct, rawPct));

		const rawIdx = Math.floor(
			Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width)) * 3,
		);
		const candidate = INTENSITY_ORDER[rawIdx];
		if (!candidate) return;
		const clamped = clampIntensityForSport(sport, candidate);
		if (clamped !== intensity) {
			pickIntensity(clamped);
		}
	}

	function handleSliderPointerDown(event: PointerEvent) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		event.preventDefault();
		isSlidingIntensity = true;
		sliderEl?.setPointerCapture(event.pointerId);
		updateIntensityFromPointer(event.clientX);
	}

	function handleSliderPointerMove(event: PointerEvent) {
		if (!isSlidingIntensity) return;
		updateIntensityFromPointer(event.clientX);
	}

	function handleSliderPointerEnd(event: PointerEvent) {
		if (!isSlidingIntensity) return;
		isSlidingIntensity = false;
		dragPercent = null;
		if (sliderEl?.hasPointerCapture(event.pointerId)) {
			sliderEl.releasePointerCapture(event.pointerId);
		}
	}

	function scrollHighlightedIntoView() {
		if (highlightedIndex < 0 || !listEl) return;
		const option = listEl.querySelector<HTMLElement>(
			`[data-option-index="${highlightedIndex}"]`,
		);
		option?.scrollIntoView({ block: 'nearest' });
	}

	function handleInput() {
		open = true;
		highlightedIndex = -1;
		intensity = clampIntensityForSport(sport, intensity);
		onChange?.();
	}

	function handleFocusOut(event: FocusEvent) {
		const nextTarget = event.relatedTarget as Node | null;
		if (nextTarget && containerEl?.contains(nextTarget)) return;
		open = false;
		highlightedIndex = -1;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (!open) {
				open = true;
				highlightedIndex = filteredPresets.length > 0 ? 0 : -1;
			} else if (filteredPresets.length > 0) {
				highlightedIndex = (highlightedIndex + 1) % filteredPresets.length;
			}
			queueMicrotask(scrollHighlightedIntoView);
			return;
		}
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (!open) {
				open = true;
				highlightedIndex =
					filteredPresets.length > 0 ? filteredPresets.length - 1 : -1;
			} else if (filteredPresets.length > 0) {
				highlightedIndex =
					highlightedIndex <= 0
						? filteredPresets.length - 1
						: highlightedIndex - 1;
			}
			queueMicrotask(scrollHighlightedIntoView);
			return;
		}
		if (event.key === 'ArrowLeft' && open) {
			const atStart =
				inputEl?.selectionStart === 0 && inputEl?.selectionEnd === 0;
			if (highlightedIndex >= 0 || atStart) {
				event.preventDefault();
				stepIntensity(-1);
				return;
			}
		}
		if (event.key === 'ArrowRight' && open) {
			const atEnd =
				inputEl?.selectionStart === sport.length &&
				inputEl?.selectionEnd === sport.length;
			if (highlightedIndex >= 0 || atEnd) {
				event.preventDefault();
				stepIntensity(1);
				return;
			}
		}
		if (event.key === 'Escape') {
			open = false;
			highlightedIndex = -1;
			inputEl?.blur();
			return;
		}
		if (event.key === 'Enter') {
			event.preventDefault();
			const highlighted =
				open && highlightedIndex >= 0
					? filteredPresets[highlightedIndex]
					: undefined;
			if (highlighted) {
				pickSport(highlighted.name);
			}
			open = false;
			highlightedIndex = -1;
			inputEl?.blur();
		}
	}
</script>

<div
	bind:this={containerEl}
	class="relative w-full"
	onfocusout={handleFocusOut}
>
	<div
		class={cn(
			'border-input bg-card focus-within:border-ring focus-within:ring-ring/50 flex h-10 w-full items-center gap-2 rounded-xl border-2 px-3 text-sm transition-colors focus-within:ring-3',
			disabled && 'cursor-not-allowed opacity-50',
		)}
	>
		<input
			bind:this={inputEl}
			{id}
			type="text"
			role="combobox"
			aria-autocomplete="list"
			aria-expanded={open}
			aria-controls={listboxId}
			aria-activedescendant={open && highlightedIndex >= 0
				? `${listboxId}-opt-${highlightedIndex}`
				: undefined}
			{disabled}
			autocomplete="off"
			placeholder="Ketik atau pilih jenis olahraga..."
			bind:value={sport}
			onfocus={() => {
				if (!disabled) open = true;
			}}
			oninput={handleInput}
			onkeydown={handleKeydown}
			class="min-w-0 flex-1 bg-transparent font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground disabled:cursor-not-allowed"
		>
		{#if trimmedSport}
			<span
				class={cn(
					'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
					intensity === 'light'
						? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
						: intensity === 'medium'
							? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
							: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
				)}
			>
				{INTENSITY_LABELS[intensity]}
			</span>
		{/if}
	</div>

	{#if open && !disabled}
		<div
			in:popoverPanel={{ duration: 180, easing: cubicOut }}
			out:popoverPanel={{ duration: 130, easing: cubicIn }}
			class="elevation-1 border-border bg-popover text-popover-foreground absolute inset-x-0 top-[calc(100%+6px)] z-50 origin-top overflow-hidden rounded-2xl border shadow-lg"
		>
			<div
				bind:this={listEl}
				id={listboxId}
				role="listbox"
				class="max-h-56 overflow-y-auto p-1.5"
			>
				{#if trimmedSport && !hasExactMatch && filteredPresets.length === 0}
					<p class="text-muted-foreground px-2.5 py-2 text-xs">
						Olahraga kustom:
						<span class="font-semibold text-foreground">{trimmedSport}</span>
					</p>
				{/if}

				{#each filteredPresets as item, i (item.name)}
					{@const selected = normalizedSport === item.name.toLowerCase()}
					{@const highlighted = i === highlightedIndex}
					<button
						id={`${listboxId}-opt-${i}`}
						type="button"
						role="option"
						aria-selected={selected}
						data-option-index={i}
						onmouseenter={() => {
							highlightedIndex = i;
						}}
						onmousedown={(e) => e.preventDefault()}
						onclick={() => {
							highlightedIndex = i;
							pickSport(item.name);
						}}
						class={cn(
							'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors',
							highlighted
								? 'bg-accent text-accent-foreground font-semibold'
								: selected
									? 'bg-muted font-semibold text-foreground'
									: 'hover:bg-muted/60 text-foreground/90 font-medium',
						)}
					>
						<span class="truncate">{item.name}</span>
						{#if selected}
							<IconCheck
								class="text-success-ink size-4 shrink-0"
								stroke={2.5}
							/>
						{/if}
					</button>
				{/each}
			</div>

			<!-- Inline Intensitas bar inside autocomplete footer -->
			<div class="border-border flex items-center gap-2.5 border-t px-3 py-2.5">
				<IconFlame
					class={cn(
						'size-4.5 shrink-0',
						intensity === 'light'
							? 'text-sky-500'
							: intensity === 'medium'
								? 'text-amber-500'
								: 'text-rose-500',
					)}
					stroke={2}
					aria-hidden="true"
				/>
				<fieldset
					bind:this={sliderEl}
					onpointerdown={handleSliderPointerDown}
					onpointermove={handleSliderPointerMove}
					onpointerup={handleSliderPointerEnd}
					onpointercancel={handleSliderPointerEnd}
					class={cn(
						'bg-muted relative grid flex-1 touch-none grid-cols-3 overflow-hidden rounded-full p-0.5 select-none',
						isSlidingIntensity ? 'cursor-grabbing' : 'cursor-grab',
					)}
					aria-label="Intensitas olahraga"
				>
					<div
						class={cn(
							'pointer-events-none absolute inset-y-0.5 left-0.5 rounded-full opacity-90 ease-out',
							isSlidingIntensity
								? 'transition-none'
								: 'transition-all duration-200',
						)}
						style={`width: calc(${intensityFillWidth} - 4px); ${intensityBarStyle}`}
						aria-hidden="true"
					></div>
					{#each INTENSITY_ORDER as level (level)}
						{@const allowed = allowedIntensities.includes(level)}
						{@const active = intensity === level}
						<button
							type="button"
							aria-pressed={active}
							disabled={!allowed}
							onmousedown={(e) => e.preventDefault()}
							onclick={() => pickIntensity(level)}
							class={cn(
								'relative z-10 rounded-full py-1 text-center text-xs font-semibold transition-colors',
								active
									? 'text-white drop-shadow-xs'
									: allowed
										? 'text-foreground/75 hover:text-foreground'
										: 'text-muted-foreground/45 cursor-not-allowed line-through',
								isSlidingIntensity
									? 'cursor-grabbing'
									: allowed && 'cursor-pointer',
							)}
						>
							{INTENSITY_LABELS[level]}
						</button>
					{/each}
				</fieldset>
			</div>
		</div>
	{/if}
</div>
