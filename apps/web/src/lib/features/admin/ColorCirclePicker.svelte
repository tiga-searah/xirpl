<script lang="ts">
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

let {
  value = $bindable('#fb923c'),
}: {
  value?: string;
} = $props();

let wheelEl = $state<HTMLDivElement | null>(null);
let dragging = $state(false);
let brightness = $state(96);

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

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  if (!HEX_PATTERN.test(hex)) return { h: 25, s: 76, v: 98 };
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

const hsv = $derived(hexToHsv(value));
const thumbPos = $derived.by(() => {
  const rad = (hsv.h * Math.PI) / 180;
  const r = (hsv.s / 100) * 50;
  return {
    x: 50 + Math.cos(rad) * r,
    y: 50 + Math.sin(rad) * r,
  };
});

function pickFromPointer(clientX: number, clientY: number) {
  if (!wheelEl) return;
  const rect = wheelEl.getBoundingClientRect();
  const radius = rect.width / 2;
  const dx = clientX - (rect.left + radius);
  const dy = clientY - (rect.top + radius);
  const dist = Math.min(Math.hypot(dx, dy), radius);
  const s = (dist / radius) * 100;
  const h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
  value = hsvToHex(h, s, brightness);
}

function handlePointerDown(e: PointerEvent) {
  dragging = true;
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  pickFromPointer(e.clientX, e.clientY);
}

function handlePointerMove(e: PointerEvent) {
  if (!dragging) return;
  pickFromPointer(e.clientX, e.clientY);
}

function handlePointerUp() {
  dragging = false;
}
</script>

<div class="flex flex-wrap items-center gap-4">
  <div
    bind:this={wheelEl}
    role="slider"
    tabindex="0"
    aria-label="Pilih warna pada lingkaran warna"
    aria-valuemin={0}
    aria-valuemax={360}
    aria-valuenow={Math.round(hsv.h)}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={handlePointerUp}
    onpointercancel={handlePointerUp}
    onkeydown={(e) => {
      if (e.key === 'ArrowRight') {
        value = hsvToHex((hsv.h + 15) % 360, Math.max(hsv.s, 75), brightness);
      } else if (e.key === 'ArrowLeft') {
        value = hsvToHex(
          (hsv.h + 345) % 360,
          Math.max(hsv.s, 75),
          brightness,
        );
      }
    }}
    class="relative size-24 shrink-0 cursor-crosshair touch-none rounded-full border border-border shadow-inner select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    style="background: radial-gradient(circle, #ffffff 0%, transparent 72%), conic-gradient(from 90deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000);"
  >
    <span
      class="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm ring-1 ring-black/40"
      style:left={`${thumbPos.x}%`}
      style:top={`${thumbPos.y}%`}
      style:background-color={value}
    ></span>
  </div>

  <div class="min-w-0 flex-1 space-y-2">
    <div class="flex items-center gap-2">
      <span
        class="size-6 shrink-0 rounded-full border border-border"
        style:background-color={value}
        aria-hidden="true"
      ></span>
      <input
        type="text"
        bind:value
        aria-label="Kode hex warna"
        placeholder="#fb923c"
        maxlength={7}
        class="h-8 w-24 rounded-lg border border-input bg-background px-2 font-mono text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
    </div>
    <label class="flex items-center gap-2 text-xs text-muted-foreground">
      <span>Terang</span>
      <input
        type="range"
        min="35"
        max="100"
        value={brightness}
        oninput={(e) => {
          brightness = Number(e.currentTarget.value);
          value = hsvToHex(hsv.h, hsv.s, brightness);
        }}
        class="h-1.5 w-24 cursor-pointer accent-primary"
      />
    </label>
  </div>
</div>
