<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import { normalizeHexColor } from './subject-colors.js';

	interface Props {
		value: string;
		onChange: (hex: string) => void;
	}

	let { value, onChange }: Props = $props();

	let wheelEl = $state<HTMLDivElement | null>(null);
	let sliderEl = $state<HTMLDivElement | null>(null);
	let wheelDragging = $state(false);
	let sliderDragging = $state(false);

	function hsvToHex(h: number, s: number, v: number): string {
		const sn = s / 100;
		const vn = v / 100;
		const c = vn * sn;
		const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
		const m = vn - c;

		let r = 0;
		let g = 0;
		let b = 0;
		if (h < 60) [r, g, b] = [c, x, 0];
		else if (h < 120) [r, g, b] = [x, c, 0];
		else if (h < 180) [r, g, b] = [0, c, x];
		else if (h < 240) [r, g, b] = [0, x, c];
		else if (h < 300) [r, g, b] = [x, 0, c];
		else [r, g, b] = [c, 0, x];

		const toHex = (n: number) =>
			Math.round((n + m) * 255)
				.toString(16)
				.padStart(2, '0');
		return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
	}

	function hexToHsv(raw: string): { h: number; s: number; v: number } {
		const hex = normalizeHexColor(raw) ?? '#fb923c';
		const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
		const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
		const b = Number.parseInt(hex.slice(5, 7), 16) / 255;

		const max = Math.max(r, g, b);
		const min = Math.min(r, g, b);
		const d = max - min;

		let h = 0;
		if (d !== 0) {
			if (max === r) h = 60 * (((g - b) / d) % 6);
			else if (max === g) h = 60 * ((b - r) / d + 2);
			else h = 60 * ((r - g) / d + 4);
		}
		if (h < 0) h += 360;

		const s = max === 0 ? 0 : (d / max) * 100;
		const v = max * 100;
		return { h, s, v };
	}

	let safeHex = $derived(normalizeHexColor(value) ?? '#fb923c');
	let hsv = $derived(hexToHsv(safeHex));
	let fullBrightHex = $derived(hsvToHex(hsv.h, hsv.s, 100));

	let thumbPos = $derived.by(() => {
		const rad = (hsv.h * Math.PI) / 180;
		const r = (hsv.s / 100) * 50;
		return {
			x: 50 + Math.cos(rad) * r,
			y: 50 + Math.sin(rad) * r,
		};
	});

	function pickWheelFromPointer(clientX: number, clientY: number) {
		if (!wheelEl) return;
		const rect = wheelEl.getBoundingClientRect();
		const radius = rect.width / 2;
		const dx = clientX - (rect.left + radius);
		const dy = clientY - (rect.top + radius);
		const dist = Math.min(Math.hypot(dx, dy), radius);
		const s = (dist / radius) * 100;
		const h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
		const nextV = Math.max(hsv.v, 25);
		onChange(hsvToHex(h, s, nextV));
	}

	function handleWheelPointerDown(e: PointerEvent) {
		wheelDragging = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		pickWheelFromPointer(e.clientX, e.clientY);
	}

	function handleWheelPointerMove(e: PointerEvent) {
		if (!wheelDragging) return;
		pickWheelFromPointer(e.clientX, e.clientY);
	}

	function handleWheelPointerUp() {
		wheelDragging = false;
	}

	function pickBrightnessFromPointer(clientX: number) {
		if (!sliderEl) return;
		const rect = sliderEl.getBoundingClientRect();
		const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
		const nextV = Math.round(ratio * 100);
		onChange(hsvToHex(hsv.h, hsv.s, nextV));
	}

	function handleSliderPointerDown(e: PointerEvent) {
		sliderDragging = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		pickBrightnessFromPointer(e.clientX);
	}

	function handleSliderPointerMove(e: PointerEvent) {
		if (!sliderDragging) return;
		pickBrightnessFromPointer(e.clientX);
	}

	function handleSliderPointerUp() {
		sliderDragging = false;
	}
</script>

<div
	class="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-5"
>
	<!-- Interactive HSV Circle Color Wheel -->
	<div
		bind:this={wheelEl}
		role="slider"
		tabindex="0"
		aria-label="Pilih warna pada lingkaran warna"
		aria-valuemin={0}
		aria-valuemax={360}
		aria-valuenow={Math.round(hsv.h)}
		onpointerdown={handleWheelPointerDown}
		onpointermove={handleWheelPointerMove}
		onpointerup={handleWheelPointerUp}
		onpointercancel={handleWheelPointerUp}
		onkeydown={(e) => {
			if (e.key === 'ArrowRight') {
				onChange(hsvToHex((hsv.h + 15) % 360, Math.max(hsv.s, 70), hsv.v));
			} else if (e.key === 'ArrowLeft') {
				onChange(hsvToHex((hsv.h + 345) % 360, Math.max(hsv.s, 70), hsv.v));
			} else if (e.key === 'ArrowUp') {
				onChange(hsvToHex(hsv.h, Math.min(100, hsv.s + 10), hsv.v));
			} else if (e.key === 'ArrowDown') {
				onChange(hsvToHex(hsv.h, Math.max(0, hsv.s - 10), hsv.v));
			}
		}}
		class="relative size-36 shrink-0 cursor-crosshair touch-none rounded-full border border-border shadow-inner select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:size-40"
		style={`background: radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 70%), conic-gradient(from 90deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000);`}
	>
		<!-- Brightness veil so wheel darkens naturally with the slider -->
		<span
			aria-hidden="true"
			class={cn(
				'pointer-events-none absolute inset-0 rounded-full bg-black motion-reduce:transition-none',
				!sliderDragging && 'transition-opacity duration-200 ease-out',
			)}
			style:opacity={(100 - hsv.v) / 100}
		></span>
		<!-- Draggable thumb indicator -->
		<span
			aria-hidden="true"
			class={cn(
				'pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/35 motion-reduce:transition-none',
				wheelDragging
					? 'scale-110 transition-transform duration-150 ease-out'
					: 'transition-[left,top,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
			)}
			style:left={`${thumbPos.x}%`}
			style:top={`${thumbPos.y}%`}
			style:background-color={safeHex}
		></span>
	</div>

	<!-- Brightness slider + preview info -->
	<div class="flex w-full min-w-0 flex-1 flex-col gap-3">
		<div class="space-y-1.5">
			<div
				class="flex items-center justify-between text-xs text-muted-foreground"
			>
				<span>Kecerahan</span>
				<span class="font-mono tabular-nums">{Math.round(hsv.v)}%</span>
			</div>
			<div
				bind:this={sliderEl}
				role="slider"
				tabindex="0"
				aria-label="Kecerahan warna"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(hsv.v)}
				onpointerdown={handleSliderPointerDown}
				onpointermove={handleSliderPointerMove}
				onpointerup={handleSliderPointerUp}
				onpointercancel={handleSliderPointerUp}
				onkeydown={(e) => {
					if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
						onChange(hsvToHex(hsv.h, hsv.s, Math.min(100, hsv.v + 5)));
					} else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
						onChange(hsvToHex(hsv.h, hsv.s, Math.max(0, hsv.v - 5)));
					}
				}}
				class="relative flex h-5 w-full cursor-pointer touch-none items-center rounded-full select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
			>
				<span
					aria-hidden="true"
					class="h-2.5 w-full rounded-full border border-border/70"
					style={`background: linear-gradient(to right, #000000, ${fullBrightHex});`}
				></span>
				<span
					aria-hidden="true"
					class={cn(
						'pointer-events-none absolute size-4 -translate-x-1/2 rounded-full border-2 border-white shadow-sm ring-1 ring-black/35 motion-reduce:transition-none',
						sliderDragging
							? 'scale-110 transition-transform duration-150 ease-out'
							: 'transition-[left,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
					)}
					style:left={`${hsv.v}%`}
					style:background-color={safeHex}
				></span>
			</div>
		</div>

		<div
			class="flex items-center gap-2.5 rounded-xl border border-border bg-background/70 px-3 py-2"
		>
			<span
				class="size-6 shrink-0 rounded-full border border-border shadow-xs transition-colors duration-200 motion-reduce:transition-none"
				style:background-color={safeHex}
				aria-hidden="true"
			></span>
			<div class="min-w-0 flex-1">
				<p
					class="font-mono text-xs font-medium text-foreground uppercase tabular-nums"
				>
					{safeHex}
				</p>
				<p class="text-[11px] text-muted-foreground">
					Geser lingkaran atau pilih preset
				</p>
			</div>
		</div>
	</div>
</div>
