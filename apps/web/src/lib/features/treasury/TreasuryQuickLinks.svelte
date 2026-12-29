<script lang="ts">
	import IconBook2 from '@tabler/icons-svelte-runes/icons/book-2';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconGridDots from '@tabler/icons-svelte-runes/icons/grid-dots';
	import TreasuryLedgerIllustration from './TreasuryLedgerIllustration.svelte';
	import TreasuryMatrixIllustration from './TreasuryMatrixIllustration.svelte';
</script>

<section class="grid gap-4 sm:grid-cols-2">
	<a
		href="/treasury/ledger"
		class="group elevation-2 relative flex flex-col justify-between overflow-hidden rounded-2xl border-brand/45 bg-[linear-gradient(135deg,var(--brand-soft)_0%,var(--card)_100%)] p-5 [--ledge-color:color-mix(in_srgb,var(--brand)_45%,var(--ledge))] hover:border-brand/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
	>
		<TreasuryLedgerIllustration />
		<div class="relative z-10 flex flex-col gap-3">
			<div class="flex items-center justify-between gap-2">
				<span
					class="flex size-10 items-center justify-center rounded-full bg-brand text-brand-fg shadow-sm"
					aria-hidden="true"
				>
					<IconBook2 class="size-5" stroke={2} />
				</span>
				<IconChevronRight
					class="size-5 shrink-0 text-brand-ink/70 transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-brand-ink"
					stroke={2.25}
					aria-hidden="true"
				/>
			</div>
			<div>
				<h2 class="font-display text-lg font-semibold text-foreground">
					Buku Kas
				</h2>
				<p class="text-muted-foreground mt-0.5 text-sm">
					Lihat semua riwayat pemasukan dan pengeluaran per bulan.
				</p>
			</div>
		</div>
	</a>

	<a
		href="/treasury/matrix"
		class="group elevation-2 relative flex flex-col justify-between overflow-hidden rounded-2xl border-warning/50 bg-[linear-gradient(135deg,var(--warning-soft)_0%,var(--card)_100%)] p-5 [--ledge-color:color-mix(in_srgb,var(--warning)_55%,var(--ledge))] hover:border-warning/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
	>
		<TreasuryMatrixIllustration />
		<div class="relative z-10 flex flex-col gap-3">
			<div class="flex items-center justify-between gap-2">
				<span
					class="flex size-10 items-center justify-center rounded-full bg-warning text-warning-fg shadow-sm"
					aria-hidden="true"
				>
					<IconGridDots class="size-5" stroke={2} />
				</span>
				<IconChevronRight
					class="size-5 shrink-0 text-warning-ink/70 transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-warning-ink"
					stroke={2.25}
					aria-hidden="true"
				/>
			</div>
			<div>
				<h2 class="font-display text-lg font-semibold text-foreground">
					Matriks Kas
				</h2>
				<p class="text-muted-foreground mt-0.5 text-sm">
					Pantau status lunas dan cicilan iuran mingguan seluruh siswa.
				</p>
			</div>
		</div>
	</a>
</section>
