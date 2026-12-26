<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { cn } from '#lib/utils/cn.js';

	const THRESHOLD = 0.82;
	const THUMB_SIZE = 40;
	const TRACK_PAD = 4;

	let {
		label = 'Geser untuk bayar',
		disabled = false,
		loading = false,
		onConfirm,
		class: className,
	}: {
		label?: string;
		disabled?: boolean;
		loading?: boolean;
		onConfirm: () => void | Promise<void>;
		class?: string;
	} = $props();

	let trackEl = $state<HTMLDivElement | null>(null);
	let dragX = $state(0);
	let dragging = $state(false);
	let confirmed = $state(false);
	let maxTravel = $state(0);
	let startClientX = 0;

	let progress = $derived(maxTravel > 0 ? Math.min(1, dragX / maxTravel) : 0);
	let locked = $derived(disabled || loading);

	function updateMaxTravel() {
		if (!trackEl) return;
		maxTravel = Math.max(0, trackEl.clientWidth - THUMB_SIZE - TRACK_PAD * 2);
	}

	function reset() {
		dragX = 0;
		dragging = false;
		confirmed = false;
	}

	$effect(() => {
		if (!loading && confirmed) {
			const timer = setTimeout(reset, 350);
			return () => clearTimeout(timer);
		}
	});

	function handlePointerDown(event: PointerEvent) {
		if (locked || confirmed) return;
		updateMaxTravel();
		if (maxTravel <= 0) return;
		dragging = true;
		startClientX = event.clientX - dragX;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function handlePointerMove(event: PointerEvent) {
		if (!dragging) return;
		const next = event.clientX - startClientX;
		dragX = Math.max(0, Math.min(maxTravel, next));
	}

	async function triggerConfirm() {
		confirmed = true;
		dragX = maxTravel;
		dragging = false;
		try {
			await onConfirm();
		} catch {
			reset();
		}
	}

	function handlePointerUp(event: PointerEvent) {
		if (!dragging) return;
		if (
			(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)
		) {
			(event.currentTarget as HTMLElement).releasePointerCapture(
				event.pointerId,
			);
		}
		if (maxTravel > 0 && dragX / maxTravel >= THRESHOLD) {
			void triggerConfirm();
		} else {
			dragging = false;
			dragX = 0;
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (locked || confirmed) return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			updateMaxTravel();
			void triggerConfirm();
		}
	}
</script>

<div
	bind:this={trackEl}
	role="slider"
	tabindex={locked ? -1 : 0}
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(progress * 100)}
	aria-disabled={locked}
	onkeydown={handleKeyDown}
	class={cn(
		'relative flex h-12 w-full items-center overflow-hidden rounded-full border-2 border-danger-ledge/40 bg-danger-soft/75 p-1 select-none touch-none outline-none focus-visible:ring-3 focus-visible:ring-danger/40',
		locked && 'cursor-not-allowed opacity-50',
		className,
	)}
>
	<div
		aria-hidden="true"
		class={cn(
			'pointer-events-none absolute inset-y-0 left-0 bg-danger/20',
			!dragging && 'transition-[width] duration-300 ease-out',
		)}
		style={`width: ${dragX + THUMB_SIZE + TRACK_PAD * 2}px;`}
	></div>

	<span
		class={cn(
			'pointer-events-none absolute inset-x-0 text-center text-sm font-semibold text-danger-ink transition-opacity duration-200',
			progress > 0.35 && 'opacity-0',
		)}
	>
		{loading ? 'Memproses...' : confirmed ? 'Tercatat' : label}
	</span>

	<button
		type="button"
		tabindex={-1}
		disabled={locked}
		onpointerdown={handlePointerDown}
		onpointermove={handlePointerMove}
		onpointerup={handlePointerUp}
		onpointercancel={handlePointerUp}
		style={`transform: translate3d(${dragX}px, 0, 0);`}
		class={cn(
			'relative z-10 flex size-10 shrink-0 cursor-grab items-center justify-center rounded-full border-2 border-danger-ledge bg-danger text-danger-fg shadow-[0_2px_0_0_var(--danger-ledge)] active:cursor-grabbing',
			!dragging &&
				'transition-transform duration-300 ease-[var(--ease-spring)]',
			locked && 'cursor-not-allowed',
		)}
	>
		{#if loading}
			<Spinner class="size-4" />
		{:else if confirmed}
			<IconCheck class="size-5" stroke={2.5} />
		{:else}
			<IconChevronRight class="size-5" stroke={2.5} />
		{/if}
	</button>
</div>
