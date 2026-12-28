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
		const next = sanitizeDigits(input.value, 99);
		minutesText = next;
		input.value = next;
		emitValue();
		if (showSeconds && next.length >= 2) secondsEl?.focus();
	}

	function handleSecondsInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const next = sanitizeDigits(input.value, 99);
		secondsText = next;
		input.value = next;
		emitValue();
	}

	function handleContainerFocusOut(event: FocusEvent) {
		const container = event.currentTarget as HTMLElement;
		const nextTarget = event.relatedTarget as Node | null;
		if (nextTarget && container.contains(nextTarget)) return;
		handlePadBlur();
	}
	function handlePadBlur() {
		let h = hoursText ? Number.parseInt(hoursText, 10) : 0;
		let m = minutesText ? Number.parseInt(minutesText, 10) : 0;
		let s = showSeconds && secondsText ? Number.parseInt(secondsText, 10) : 0;

		if (!hoursText && !minutesText && (!showSeconds || !secondsText)) return;

		if (showSeconds && s >= 60) {
			m += Math.floor(s / 60);
			s %= 60;
		}
		if (m >= 60) {
			h += Math.floor(m / 60);
			m %= 60;
		}

		const totalMinutes = h * 60 + m + (s >= 30 ? 1 : 0);
		if (totalMinutes > maxMinutes) {
			h = Math.floor(maxMinutes / 60);
			m = maxMinutes % 60;
			s = 0;
		}

		hoursText = h > 0 ? String(h).padStart(2, '0') : '';
		minutesText = h > 0 || m > 0 ? String(m).padStart(2, '0') : '';
		if (showSeconds) {
			secondsText = h > 0 || m > 0 || s > 0 ? String(s).padStart(2, '0') : '';
		}
		emitValue();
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
<!-- biome-ignore lint/a11y/noStaticElementInteractions: container delegates click focus to first numeric input -->
<!-- biome-ignore lint/a11y/useKeyWithClickEvents: inner inputs handle keyboard navigation directly -->
<div
	onclick={(e) => {
		if (
			!disabled &&
			e.target !== minutesEl &&
			e.target !== secondsEl &&
			e.target !== hoursEl
		) {
			if (showSeconds && secondsText) secondsEl?.focus();
			else if (minutesText) minutesEl?.focus();
			else hoursEl?.focus();
		}
	}}
	onfocusout={handleContainerFocusOut}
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
				onkeydown={(e) => handleBackspace(e, secondsText, minutesEl)}
				class="w-7 bg-transparent text-center font-semibold text-foreground tabular-nums outline-none placeholder:text-muted-foreground/60"
			>
			<span class="text-muted-foreground font-medium select-none">d</span>
		</div>
	{/if}
</div>
