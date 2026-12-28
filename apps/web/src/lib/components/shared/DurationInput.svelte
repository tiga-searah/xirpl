<script lang="ts">
	import { cn } from '#lib/utils/cn.js';

	let {
		id,
		value = $bindable<string | number | null>(''),
		disabled = false,
		maxMinutes = 1440,
		showSeconds = false,
		oninput,
		class: className,
	}: {
		id?: string;
		value?: string | number | null;
		disabled?: boolean;
		maxMinutes?: number;
		showSeconds?: boolean;
		oninput?: (totalMinutes: number | null) => void;
		class?: string;
	} = $props();

	let hoursText = $state('');
	let minutesText = $state('');
	let secondsText = $state('');
	let lastSyncedValue = $state<string>('');

	let hoursEl = $state<HTMLInputElement | null>(null);
	let minutesEl = $state<HTMLInputElement | null>(null);
	let secondsEl = $state<HTMLInputElement | null>(null);

	function toTotalMinutesNumber(val: string | number | null): number | null {
		if (val === null || val === undefined) return null;
		const raw = String(val).trim();
		if (!raw) return null;
		const parsed = Number.parseInt(raw, 10);
		return Number.isNaN(parsed) || parsed < 0 ? null : parsed;
	}

	// Hydrate segments whenever parent resets or loads a new value externally
	$effect(() => {
		const normalized =
			value === null || value === undefined ? '' : String(value);
		if (normalized === lastSyncedValue) return;
		lastSyncedValue = normalized;
		const total = toTotalMinutesNumber(value);
		if (total === null || total === 0) {
			hoursText = '';
			minutesText = '';
			secondsText = '';
			return;
		}
		const h = Math.floor(total / 60);
		const m = total % 60;
		hoursText = h > 0 ? String(h).padStart(2, '0') : '';
		minutesText = h > 0 || m > 0 ? String(m).padStart(2, '0') : '';
		secondsText = showSeconds && (h > 0 || m > 0) ? '00' : '';
	});

	function emitValue() {
		const h = hoursText ? Number.parseInt(hoursText, 10) : 0;
		const m = minutesText ? Number.parseInt(minutesText, 10) : 0;
		const s = showSeconds && secondsText ? Number.parseInt(secondsText, 10) : 0;

		if (!hoursText && !minutesText && (!showSeconds || !secondsText)) {
			lastSyncedValue = '';
			value = '';
			oninput?.(null);
			return;
		}

		const total = Math.min(maxMinutes, h * 60 + m + (s >= 30 ? 1 : 0));
		const next = total > 0 ? String(total) : '';
		lastSyncedValue = next;
		value = next;
		oninput?.(total > 0 ? total : null);
	}

	function sanitizeDigits(raw: string, max: number): string {
		const digits = raw.replace(/\D/g, '').slice(0, 2);
		if (!digits) return '';
		const n = Number.parseInt(digits, 10);
		if (n > max) return String(max).padStart(digits.length, '0');
		return digits;
	}

	function handleHoursInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const maxH = Math.floor(maxMinutes / 60);
		const next = sanitizeDigits(input.value, maxH);
		hoursText = next;
		input.value = next;
		emitValue();
		if (next.length >= 2) minutesEl?.focus();
	}

	function handleMinutesInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const next = sanitizeDigits(input.value, 59);
		minutesText = next;
		input.value = next;
		emitValue();
		if (showSeconds && next.length >= 2) secondsEl?.focus();
	}

	function handleSecondsInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const next = sanitizeDigits(input.value, 59);
		secondsText = next;
		input.value = next;
		emitValue();
	}

	function handlePadBlur(part: 'h' | 'm' | 's') {
		if (part === 'h' && hoursText.length === 1) {
			hoursText = hoursText.padStart(2, '0');
		} else if (part === 'm' && minutesText.length === 1) {
			minutesText = minutesText.padStart(2, '0');
		} else if (part === 's' && secondsText.length === 1) {
			secondsText = secondsText.padStart(2, '0');
		}
	}

	function handleBackspace(
		event: KeyboardEvent,
		current: string,
		prevEl: HTMLInputElement | null,
	) {
		if (event.key === 'Backspace' && !current) {
			event.preventDefault();
			prevEl?.focus();
		}
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	onclick={(e) => {
		if (
			!disabled &&
			e.target !== minutesEl &&
			e.target !== secondsEl &&
			e.target !== hoursEl
		) {
			hoursEl?.focus();
		}
	}}
	class={cn(
		'border-input bg-card focus-within:border-ring focus-within:ring-ring/50 flex h-10 w-fit cursor-text items-center gap-1 rounded-xl border-2 px-3 text-sm transition-colors focus-within:ring-3',
		disabled && 'cursor-not-allowed opacity-50',
		className,
	)}
>
	<div class="flex items-center">
		<input
			bind:this={hoursEl}
			{id}
			type="text"
			inputmode="numeric"
			maxlength={2}
			placeholder="00"
			{disabled}
			value={hoursText}
			aria-label="Jam"
			oninput={handleHoursInput}
			onblur={() => handlePadBlur('h')}
			class="w-7 bg-transparent text-center font-semibold text-foreground tabular-nums outline-none placeholder:text-muted-foreground/60"
		>
		<span class="text-muted-foreground font-medium select-none">j</span>
	</div>

	<span class="text-border px-0.5 select-none" aria-hidden="true">:</span>

	<div class="flex items-center">
		<input
			bind:this={minutesEl}
			type="text"
			inputmode="numeric"
			maxlength={2}
			placeholder="00"
			{disabled}
			value={minutesText}
			aria-label="Menit"
			oninput={handleMinutesInput}
			onblur={() => handlePadBlur('m')}
			onkeydown={(e) => handleBackspace(e, minutesText, hoursEl)}
			class="w-7 bg-transparent text-center font-semibold text-foreground tabular-nums outline-none placeholder:text-muted-foreground/60"
		>
		<span class="text-muted-foreground font-medium select-none">m</span>
	</div>

	{#if showSeconds}
		<span class="text-border px-0.5 select-none" aria-hidden="true">:</span>

		<div class="flex items-center">
			<input
				bind:this={secondsEl}
				type="text"
				inputmode="numeric"
				maxlength={2}
				placeholder="00"
				{disabled}
				value={secondsText}
				aria-label="Detik"
				oninput={handleSecondsInput}
				onblur={() => handlePadBlur('s')}
				onkeydown={(e) => handleBackspace(e, secondsText, minutesEl)}
				class="w-7 bg-transparent text-center font-semibold text-foreground tabular-nums outline-none placeholder:text-muted-foreground/60"
			>
			<span class="text-muted-foreground font-medium select-none">d</span>
		</div>
	{/if}
</div>
