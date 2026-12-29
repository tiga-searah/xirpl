<script lang="ts">
	import IconCalendarMonth from '@tabler/icons-svelte-runes/icons/calendar-month';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils/cn.js';

	const MONTHS_SHORT = [
		'Jan',
		'Feb',
		'Mar',
		'Apr',
		'Mei',
		'Jun',
		'Jul',
		'Agu',
		'Sep',
		'Okt',
		'Nov',
		'Des',
	] as const;

	const MONTHS_LONG = [
		'Januari',
		'Februari',
		'Maret',
		'April',
		'Mei',
		'Juni',
		'Juli',
		'Agustus',
		'September',
		'Oktober',
		'November',
		'Desember',
	] as const;

	let {
		value = $bindable(''),
		id,
		ariaLabel = 'Pilih bulan',
		disabled = false,
		showStepper = false,
		prevDisabled = false,
		nextDisabled = false,
		onPrev,
		onNext,
		isMonthDisabled,
		class: className,
		onValueChange,
	}: {
		value?: string;
		id?: string;
		ariaLabel?: string;
		disabled?: boolean;
		showStepper?: boolean;
		prevDisabled?: boolean;
		nextDisabled?: boolean;
		onPrev?: () => void;
		onNext?: () => void;
		isMonthDisabled?: (ym: string) => boolean;
		class?: string;
		onValueChange?: (next: string) => void;
	} = $props();

	let open = $state(false);
	let currentParts = $derived.by(() => {
		const match = /^(\d{4})-(\d{2})$/.exec(value);
		const now = new Date();
		if (!match) return { year: now.getFullYear(), month: now.getMonth() + 1 };
		return {
			year: Number.parseInt(match[1] ?? '', 10),
			month: Number.parseInt(match[2] ?? '', 10),
		};
	});
	let viewYear = $state(new Date().getFullYear());
	let label = $derived(
		`${MONTHS_LONG[currentParts.month - 1] ?? ''} ${currentParts.year}`.trim(),
	);

	$effect(() => {
		if (open) viewYear = currentParts.year;
	});

	function selectMonth(monthNumber: number) {
		const next = `${viewYear}-${String(monthNumber).padStart(2, '0')}`;
		value = next;
		onValueChange?.(next);
		open = false;
	}
</script>

{#snippet pickerPopover()}
	<Popover.Root bind:open>
		<Popover.Trigger {id} {disabled}>
			{#snippet child({ props })}
				<Button
					{...props}
					type="button"
					variant="outline"
					aria-label={ariaLabel}
					{disabled}
					class={cn(
						'h-10 w-full justify-between rounded-xl px-3 font-semibold shadow-none!',
						showStepper && 'min-w-44 flex-1',
						className,
					)}
				>
					<span class="truncate">{label}</span>
					<IconCalendarMonth data-icon="inline-end" stroke={2} />
				</Button>
			{/snippet}
		</Popover.Trigger>
		<Popover.Content class="w-64 p-3" align={showStepper ? 'center' : 'start'}>
			<div class="mb-3 flex items-center justify-between gap-2">
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label="Tahun sebelumnya"
					onclick={() => (viewYear -= 1)}
				>
					<IconChevronLeft stroke={2} />
				</Button>
				<span class="font-display text-base font-bold tabular-nums">
					{viewYear}
				</span>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label="Tahun berikutnya"
					onclick={() => (viewYear += 1)}
				>
					<IconChevronRight stroke={2} />
				</Button>
			</div>
			<div class="grid grid-cols-3 gap-1.5">
				{#each MONTHS_SHORT as shortName, index (shortName)}
					{const ym = $derived(
						`${viewYear}-${String(index + 1).padStart(2, '0')}`,
					)}
					<Button
						type="button"
						variant={viewYear === currentParts.year &&
						index + 1 === currentParts.month
							? 'default'
							: 'ghost'}
						size="sm"
						class="shadow-none!"
						disabled={isMonthDisabled?.(ym) ?? false}
						onclick={() => selectMonth(index + 1)}
					>
						{shortName}
					</Button>
				{/each}
			</div>
		</Popover.Content>
	</Popover.Root>
{/snippet}

{#if showStepper}
	<div class="flex w-full items-center gap-1.5 sm:w-auto">
		<Button
			type="button"
			size="icon"
			variant="outline"
			aria-label="Bulan sebelumnya"
			class="size-10 shrink-0 rounded-xl shadow-none!"
			disabled={disabled || prevDisabled}
			onclick={onPrev}
		>
			<IconChevronLeft stroke={2} />
		</Button>
		{@render pickerPopover()}
		<Button
			type="button"
			size="icon"
			variant="outline"
			aria-label="Bulan berikutnya"
			class="size-10 shrink-0 rounded-xl shadow-none!"
			disabled={disabled || nextDisabled}
			onclick={onNext}
		>
			<IconChevronRight stroke={2} />
		</Button>
	</div>
{:else}
	{@render pickerPopover()}
{/if}
