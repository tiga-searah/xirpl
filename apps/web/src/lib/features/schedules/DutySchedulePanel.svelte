<script lang="ts">
	import IconGridDots from '@tabler/icons-svelte-runes/icons/grid-dots';
	import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconUsersGroup from '@tabler/icons-svelte-runes/icons/users-group';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot, {
		type MascotPose,
		type MascotTool,
	} from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import {
		getIndonesianDayLabel,
		getWibDayKey,
	} from '#lib/features/home/schedule-clock.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';
	import type {
		DayOfWeek,
		ScheduleDutyItem,
		SimpleMemberOption,
	} from './types.js';

	const DAYS: {
		key: DayOfWeek;
		label: string;
		pose: MascotPose;
		tool: MascotTool;
	}[] = [
		{ key: 'monday', label: 'Senin', pose: 'cheer', tool: 'broom' },
		{ key: 'tuesday', label: 'Selasa', pose: 'happy', tool: 'mop' },
		{ key: 'wednesday', label: 'Rabu', pose: 'cozy', tool: 'duster' },
		{ key: 'thursday', label: 'Kamis', pose: 'cheer', tool: 'bucket' },
		{ key: 'friday', label: 'Jumat', pose: 'happy', tool: 'dustpan' },
	];

	const VIEW_OPTIONS = [
		{ mode: 'grid', label: 'Semua Hari', icon: IconGridDots },
		{ mode: 'timeline', label: 'Harian', icon: IconLayoutList },
	] as const;

	const auth = getAuthContext();
	const initialTodayKey = getWibDayKey(new Date());

	let now = $state<Date>(new Date());
	let viewMode = $state<'grid' | 'timeline'>('grid');
	let isTransitioning = $state(false);
	let activeDay = $state<DayOfWeek>(
		DAYS.some((item) => item.key === initialTodayKey)
			? initialTodayKey
			: 'monday',
	);
	let duty = $state<ScheduleDutyItem[]>([]);
	let members = $state<SimpleMemberOption[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editDay = $state<DayOfWeek | null>(null);
	let selectedUserIds = $state<string[]>([]);
	let saving = $state(false);

	let transitionTimerA: ReturnType<typeof setTimeout> | undefined;
	let transitionTimerB: ReturnType<typeof setTimeout> | undefined;

	let canManage = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'schedules.duty.update',
		),
	);

	let liveDayKey = $derived(getWibDayKey(now));
	let liveDayLabel = $derived(getIndonesianDayLabel(liveDayKey));
	let isWeekend = $derived(
		liveDayKey === 'saturday' || liveDayKey === 'sunday',
	);

	let groupedDays = $derived(
		DAYS.map((day) => ({
			...day,
			items: duty.filter((item) => item.day === day.key),
		})),
	);

	let todayDutyCount = $derived(
		duty.filter((item) => item.day === liveDayKey).length,
	);

	let activeDayGroup = $derived(
		groupedDays.find((item) => item.key === activeDay) ?? groupedDays[0],
	);

	function handleViewChange(nextMode: 'grid' | 'timeline') {
		if (viewMode === nextMode) return;
		clearTimeout(transitionTimerA);
		clearTimeout(transitionTimerB);
		isTransitioning = true;
		transitionTimerA = setTimeout(() => {
			viewMode = nextMode;
			transitionTimerB = setTimeout(() => {
				isTransitioning = false;
			}, 40);
		}, 180);
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.schedules.duty.get();
			duty = unwrapApi(response).data as ScheduleDutyItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Jadwal piket belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function openEditor(day: DayOfWeek) {
		editDay = day;
		selectedUserIds = duty
			.filter((item) => item.day === day)
			.map((item) => item.userId);
		if (members.length === 0) {
			try {
				const response = await api.users.get({
					query: { limit: 100, role: 'student' },
				});
				const payload = unwrapApi(response).data as SimpleMemberOption[];
				members = payload;
			} catch {
				members = [];
			}
		}
	}

	function toggleUser(userId: string, checked: boolean) {
		if (checked) {
			if (!selectedUserIds.includes(userId)) {
				selectedUserIds = [...selectedUserIds, userId];
			}
		} else {
			selectedUserIds = selectedUserIds.filter((id) => id !== userId);
		}
	}

	async function saveDuty() {
		const targetDay = editDay;
		if (!targetDay) return;
		saving = true;
		try {
			unwrapApi(
				await api.schedules.duty.put({
					day: targetDay,
					items: selectedUserIds.map((userId) => ({ day: targetDay, userId })),
				}),
			);
			toast.success('Jadwal piket diperbarui.');
			editDay = null;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Jadwal piket gagal disimpan.',
			);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});

	$effect(() => {
		now = new Date();
		const timer = setInterval(() => {
			now = new Date();
		}, 60_000);
		return () => {
			clearInterval(timer);
			clearTimeout(transitionTimerA);
			clearTimeout(transitionTimerB);
		};
	});
</script>

<div class="flex flex-col gap-6">
	<!-- Compact Stats Strip -->
	<div
		class="grid grid-cols-3 divide-x divide-dashed divide-border border-y border-dashed border-border"
	>
		<div class="py-3 pr-2 sm:py-3.5 sm:pr-4">
			<p class="text-muted-foreground truncate text-xs font-medium">Hari Ini</p>
			<p
				class="text-foreground mt-0.5 truncate text-base font-semibold tabular-nums sm:text-lg"
			>
				{liveDayLabel}
			</p>
		</div>
		<div class="px-2 py-3 sm:px-4 sm:py-3.5">
			<p class="text-muted-foreground truncate text-xs font-medium">
				Total Petugas
			</p>
			<p
				class="text-foreground mt-0.5 truncate text-base font-semibold tabular-nums sm:text-lg"
			>
				{duty.length} siswa
			</p>
		</div>
		<div class="py-3 pl-2 sm:py-3.5 sm:pl-4">
			<p class="text-muted-foreground truncate text-xs font-medium">
				Bertugas Hari Ini
			</p>
			<p
				class="text-foreground mt-0.5 truncate text-base font-semibold tabular-nums sm:text-lg"
			>
				{isWeekend ? 'Libur' : `${todayDutyCount} siswa`}
			</p>
		</div>
	</div>

	<!-- Toolbar: Day selector (in timeline) + view toggle -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div
			class="no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto"
		>
			{#if viewMode === 'timeline'}
				<ToggleGroup.Root
					type="single"
					value={activeDay}
					onValueChange={(value) => {
						if (value) activeDay = value as DayOfWeek;
					}}
					variant="outline"
					size="sm"
					spacing={1}
					class="w-max"
				>
					{#each DAYS as day (day.key)}
						<ToggleGroup.Item value={day.key}>{day.label}</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
			{/if}
		</div>

		<fieldset
			class="bg-muted/60 flex items-center gap-1 rounded-lg p-1"
			aria-label="Mode tampilan piket"
		>
			{#each VIEW_OPTIONS as option (option.mode)}
				{const Icon = $derived(option.icon)}
				{const active = $derived(viewMode === option.mode)}
				<button
					type="button"
					onclick={() => handleViewChange(option.mode)}
					aria-pressed={active}
					class={cn(
						'relative flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors outline-none',
						active
							? 'bg-background text-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground',
					)}
				>
					<Icon class="size-4" />
					{option.label}
				</button>
			{/each}
		</fieldset>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	<div
		class={cn(
			'transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none',
			isTransitioning ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100',
		)}
	>
		{#if loading && duty.length === 0}
			<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
				<Skeleton class="h-44 w-full rounded-2xl" />
				<Skeleton class="h-44 w-full rounded-2xl" />
				<Skeleton class="h-44 w-full rounded-2xl" />
			</div>
		{:else if viewMode === 'timeline'}
			{const day = $derived(activeDayGroup)}
			{const isTodayCard = $derived(day.key === liveDayKey)}
			<div class="relative mx-auto max-w-2xl pt-12">
				<div
					class="pointer-events-none absolute top-0 right-2 z-10 w-24 sm:w-28"
					aria-hidden="true"
				>
					<XiRplMascot
						pose={day.pose}
						tool={day.tool}
						size={112}
						class="h-auto w-full"
					/>
				</div>

				<section
					class={cn(
						'elevation-1 rounded-2xl bg-card px-5 py-4',
						isTodayCard ? 'border-brand/60' : 'border-border',
					)}
				>
					<div
						class="flex items-center justify-between gap-3 pr-20 pb-4 sm:pr-24"
					>
						<div class="min-w-0">
							<div class="flex items-center gap-2">
								<h3
									class="font-display text-foreground truncate text-xl font-semibold"
								>
									{day.label}
								</h3>
								{#if isTodayCard}
									<Badge variant="default" class="px-1.5 py-0 text-[10px]">
										Hari Ini
									</Badge>
								{/if}
							</div>
							<p
								class="text-muted-foreground mt-0.5 text-xs font-medium tabular-nums"
							>
								{day.items.length} petugas piket
							</p>
						</div>
						{#if canManage}
							<Button
								variant="outline"
								size="sm"
								onclick={() => openEditor(day.key)}
							>
								<IconPencil data-icon="inline-start" />
								Atur
							</Button>
						{/if}
					</div>

					<div class="border-t border-dashed border-border">
						{#if day.items.length === 0}
							<p
								class="text-muted-foreground py-8 text-center text-sm font-medium"
							>
								Belum ada petugas piket untuk hari {day.label}.
							</p>
						{:else}
							<ol
								class="divide-y divide-dashed divide-border"
								aria-label={`Petugas piket hari ${day.label}`}
							>
								{#each day.items as entry, idx (entry.id)}
									<li>
										<a
											href={entry.user ? `/users/${entry.user.username}` : '#'}
											class="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/40"
										>
											<span
												class="text-muted-foreground w-5 shrink-0 text-center text-xs tabular-nums"
												aria-hidden="true"
											>
												{idx + 1}
											</span>
											<UserAvatar
												name={entry.user?.displayName ?? 'Siswa'}
												src={entry.user?.avatarUrl ?? null}
												size="sm"
											/>
											<span class="min-w-0 truncate">
												{entry.user?.displayName ?? 'Siswa'}
											</span>
										</a>
									</li>
								{/each}
							</ol>
						{/if}
					</div>
				</section>
			</div>
		{:else}
			<div
				class="grid items-stretch gap-x-5 gap-y-12 pt-12 sm:grid-cols-2 lg:grid-cols-6"
			>
				{#each groupedDays as day (day.key)}
					{const isTodayCard = $derived(day.key === liveDayKey)}
					<section
						class={cn(
							'elevation-1 relative rounded-2xl bg-card px-4 py-3.5 lg:col-span-2',
							isTodayCard ? 'border-brand/60' : 'border-border',
							day.key === 'thursday' && 'lg:col-start-2',
							day.key === 'friday' && 'lg:col-start-4',
						)}
					>
						<div
							class="pointer-events-none absolute -top-11 -right-2 z-10 w-20"
							aria-hidden="true"
						>
							<XiRplMascot
								pose={day.pose}
								tool={day.tool}
								size={80}
								class="h-auto w-full"
							/>
						</div>

						<div class="flex items-center justify-between gap-2 pb-3">
							<div class="flex min-w-0 flex-wrap items-center gap-1.5">
								<h3
									class="font-display text-foreground min-w-0 truncate text-lg font-semibold"
								>
									{day.label}
								</h3>
								{#if isTodayCard}
									<Badge variant="default" class="px-1.5 py-0 text-[10px]">
										Hari Ini
									</Badge>
								{/if}
							</div>
							<div class="flex shrink-0 items-center gap-1.5 pr-16">
								<span
									class="text-muted-foreground flex items-center gap-1 text-xs font-medium tabular-nums"
								>
									<IconUsersGroup class="size-3.5" aria-hidden="true" />
									{day.items.length}
								</span>
								{#if canManage}
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={`Atur piket ${day.label}`}
										onclick={() => openEditor(day.key)}
									>
										<IconPencil />
									</Button>
								{/if}
							</div>
						</div>

						<div class="border-t border-dashed border-border">
							{#if day.items.length === 0}
								<p class="text-muted-foreground py-4 text-center text-sm">
									Belum ada petugas piket.
								</p>
							{:else}
								<ol
									class="divide-y divide-dashed divide-border"
									aria-label={`Petugas piket hari ${day.label}`}
								>
									{#each day.items as entry, idx (entry.id)}
										<li>
											<a
												href={entry.user
													? `/users/${entry.user.username}`
													: '#'}
												class="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/40"
											>
												<span
													class="text-muted-foreground w-4 shrink-0 text-center text-xs tabular-nums"
													aria-hidden="true"
												>
													{idx + 1}
												</span>
												<UserAvatar
													name={entry.user?.displayName ?? 'Siswa'}
													src={entry.user?.avatarUrl ?? null}
													size="sm"
												/>
												<span class="min-w-0 truncate">
													{entry.user?.displayName ?? 'Siswa'}
												</span>
											</a>
										</li>
									{/each}
								</ol>
							{/if}
						</div>
					</section>
				{/each}
			</div>
		{/if}
	</div>
</div>

<Dialog.Root
	open={editDay !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) editDay = null;
	}}
>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>
				Atur Piket {DAYS.find((d) => d.key === editDay)?.label ?? ''}
			</Dialog.Title>
			<Dialog.Description>
				Pilih siswa yang bertugas piket pada hari ini.
			</Dialog.Description>
		</Dialog.Header>

		<div class="divide-y divide-dashed divide-border">
			{#each members as member (member.id)}
				<label
					for={`duty-${member.id}`}
					class="-mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-medium transition-colors hover:bg-muted/40"
				>
					<Checkbox
						id={`duty-${member.id}`}
						checked={selectedUserIds.includes(member.id)}
						onCheckedChange={(checked) =>
							toggleUser(member.id, Boolean(checked))}
					/>
					<UserAvatar
						name={member.displayName}
						src={member.avatarUrl}
						size="sm"
					/>
					<span class="truncate">{member.displayName}</span>
				</label>
			{/each}
		</div>

		<Dialog.Footer>
			<Button
				variant="outline"
				disabled={saving}
				onclick={() => (editDay = null)}
			>
				Batal
			</Button>
			<Button disabled={saving} onclick={saveDuty}>
				{#if saving}
					<Spinner data-icon="inline-start" />
				{/if}
				Simpan
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
