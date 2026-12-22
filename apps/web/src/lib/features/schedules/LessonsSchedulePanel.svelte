<script lang="ts">
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import {
		formatShortClock,
		getWibDayKey,
	} from '#lib/features/home/schedule-clock.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import type { DayOfWeek, ScheduleLesson } from './types.js';

	const DAYS: { key: DayOfWeek; label: string }[] = [
		{ key: 'monday', label: 'Senin' },
		{ key: 'tuesday', label: 'Selasa' },
		{ key: 'wednesday', label: 'Rabu' },
		{ key: 'thursday', label: 'Kamis' },
		{ key: 'friday', label: 'Jumat' },
	];

	const auth = getAuthContext();
	const todayKey = getWibDayKey(new Date());

	let activeDay = $state<DayOfWeek>(
		DAYS.some((item) => item.key === todayKey) ? todayKey : 'monday',
	);
	let lessons = $state<ScheduleLesson[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editOpen = $state(false);
	let saving = $state(false);
	let draftItems = $state<
		{
			startPeriod: number;
			endPeriod: number;
			subject: string;
			teacherName: string;
			room: string;
		}[]
	>([]);

	let canManage = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'schedules.lessons.update',
		),
	);

	let activeDayLabel = $derived(
		DAYS.find((item) => item.key === activeDay)?.label ?? activeDay,
	);

	let dayLessons = $derived(
		lessons
			.filter((item) => item.day === activeDay)
			.toSorted((a, b) => a.startPeriod - b.startPeriod),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.schedules.lessons.get();
			lessons = unwrapApi(response).data as ScheduleLesson[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Jadwal pelajaran belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function openEditor() {
		draftItems = dayLessons.map((item) => ({
			startPeriod: item.startPeriod,
			endPeriod: item.endPeriod,
			subject: item.subject,
			teacherName: item.teacherName ?? '',
			room: item.room ?? '',
		}));
		editOpen = true;
	}

	function addDraftRow() {
		const lastEnd = draftItems.at(-1)?.endPeriod ?? 0;
		draftItems = [
			...draftItems,
			{
				startPeriod: lastEnd + 1,
				endPeriod: lastEnd + 2,
				subject: '',
				teacherName: '',
				room: '',
			},
		];
	}

	function removeDraftRow(index: number) {
		draftItems = draftItems.filter((_, idx) => idx !== index);
	}

	async function saveDraft(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			const payload = draftItems
				.map((item) => ({
					day: activeDay,
					startPeriod: Number(item.startPeriod),
					endPeriod: Number(item.endPeriod),
					subject: item.subject.trim(),
					teacherName: item.teacherName.trim() || null,
					room: item.room.trim() || null,
				}))
				.filter((item) => item.subject);
			unwrapApi(
				await api.schedules.lessons.put({
					day: activeDay,
					items: payload,
				}),
			);
			toast.success(`Jadwal hari ${activeDayLabel} disimpan.`);
			editOpen = false;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Jadwal gagal disimpan.',
			);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<ToggleGroup.Root
			type="single"
			value={activeDay}
			onValueChange={(value) => {
				if (value) activeDay = value as DayOfWeek;
			}}
			variant="outline"
			size="sm"
			spacing={1}
		>
			{#each DAYS as day (day.key)}
				<ToggleGroup.Item value={day.key}>{day.label}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>

		{#if canManage}
			<Button variant="outline" size="sm" onclick={openEditor}>
				<IconPencil data-icon="inline-start" />
				Atur {activeDayLabel}
			</Button>
		{/if}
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

	{#if loading && lessons.length === 0}
		<div class="flex flex-col gap-3">
			<Skeleton class="h-18 w-full rounded-2xl" />
			<Skeleton class="h-18 w-full rounded-2xl" />
			<Skeleton class="h-18 w-full rounded-2xl" />
		</div>
	{:else if dayLessons.length === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Media variant="icon"><IconClock /></Empty.Media>
				<Empty.Title>Belum ada pelajaran</Empty.Title>
				<Empty.Description>
					Jadwal pelajaran hari {activeDayLabel} belum diatur.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="flex flex-col gap-2.5">
			{#each dayLessons as lesson (lesson.id)}
				<div
					class="flex flex-col gap-2 rounded-2xl border-2 border-border border-l-4 border-l-brand bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:gap-5 sm:px-5"
				>
					<div
						class="w-24 shrink-0 text-sm font-bold text-brand-ink tabular-nums"
					>
						{#if lesson.startTime && lesson.endTime}
							{formatShortClock(lesson.startTime)}–{formatShortClock(
								lesson.endTime,
							)}
						{:else}
							Jam {lesson.startPeriod}–{lesson.endPeriod}
						{/if}
					</div>
					<div class="min-w-0 flex-1">
						<p
							class="font-display truncate text-base font-bold text-foreground"
						>
							{lesson.subject}
						</p>
						<p class="text-muted-foreground text-xs font-medium">
							{lesson.teacherName ?? 'Guru belum diisi'}
							{#if lesson.room}
								· Ruang {lesson.room}
							{/if}
						</p>
					</div>
					<Badge variant="outline" class="w-fit shrink-0 tabular-nums">
						Jam
						{lesson.startPeriod === lesson.endPeriod
							? lesson.startPeriod
							: `${lesson.startPeriod}–${lesson.endPeriod}`}
					</Badge>
				</div>
			{/each}
		</div>
	{/if}
</div>

<Dialog.Root bind:open={editOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>Atur Jadwal {activeDayLabel}</Dialog.Title>
			<Dialog.Description>
				Mengganti seluruh daftar pelajaran untuk hari {activeDayLabel}.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveDraft}>
			<div class="flex flex-col gap-2.5">
				{#each draftItems as item, index (index)}
					<div
						class="grid gap-2 rounded-xl border-2 border-border p-3 sm:grid-cols-[72px_72px_1fr_1fr_100px_auto]"
					>
						<Input
							type="number"
							min={0}
							bind:value={item.startPeriod}
							aria-label="Jam mulai"
							placeholder="Mulai"
						/>
						<Input
							type="number"
							min={0}
							bind:value={item.endPeriod}
							aria-label="Jam selesai"
							placeholder="Selesai"
						/>
						<Input
							bind:value={item.subject}
							placeholder="Mata pelajaran"
							required
						/>
						<Input bind:value={item.teacherName} placeholder="Guru" />
						<Input bind:value={item.room} placeholder="Ruang" />
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label="Hapus baris"
							onclick={() => removeDraftRow(index)}
						>
							<IconTrash />
						</Button>
					</div>
				{/each}
			</div>

			<Button
				type="button"
				variant="outline"
				size="sm"
				class="w-fit"
				onclick={addDraftRow}
			>
				<IconPlus data-icon="inline-start" />
				Tambah Pelajaran
			</Button>

			<Dialog.Footer>
				<Button
					type="button"
					variant="outline"
					disabled={saving}
					onclick={() => (editOpen = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{/if}
					Simpan Jadwal
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
