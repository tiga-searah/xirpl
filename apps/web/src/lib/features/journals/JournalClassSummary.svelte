<script lang="ts">
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import StudentJournalSheet from './StudentJournalSheet.svelte';
	import type { ClassJournalStudent, ClassJournalSummary } from './types.js';

	const BUCKET_LABELS = ['0-20', '21-40', '41-60', '61-80', '81-100'] as const;

	let {
		from,
		to,
	}: {
		from: string;
		to: string;
	} = $props();

	let data = $state.raw<ClassJournalSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let forbidden = $state(false);
	let search = $state('');
	let selectedStudent = $state<ClassJournalStudent | null>(null);

	let filteredStudents = $derived.by(() => {
		const list = data?.students ?? [];
		const q = search.trim().toLowerCase();
		if (!q) return list;
		return list.filter(
			(item) =>
				item.user.displayName.toLowerCase().includes(q) ||
				item.user.username.toLowerCase().includes(q),
		);
	});

	let renderedBuckets = $derived.by(() => {
		const distribution = data?.summary.scoreDistribution;
		const maxCount = Math.max(
			1,
			...BUCKET_LABELS.map((key) => distribution?.[key] ?? 0),
		);
		return BUCKET_LABELS.map((label) => {
			const count = distribution?.[label] ?? 0;
			return {
				label,
				count,
				heightPct:
					count > 0 ? Math.max(8, Math.round((count / maxCount) * 100)) : 0,
			};
		});
	});

	let moduleAverages = $derived(
		data
			? [
					{ label: 'Absen', value: data.summary.averageModules.checkin },
					{ label: 'Ibadah', value: data.summary.averageModules.worship },
					{ label: 'Olahraga', value: data.summary.averageModules.exercise },
					{ label: 'Belajar', value: data.summary.averageModules.study },
				]
			: [],
	);

	async function load(rangeFrom: string, rangeTo: string) {
		loading = true;
		error = null;
		forbidden = false;
		try {
			const response = await api.journals.summary.get({
				query: { from: rangeFrom, to: rangeTo },
			});
			data = unwrapApi(response).data as ClassJournalSummary;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			if (err instanceof ApiError && err.status === 403) {
				forbidden = true;
				return;
			}
			error =
				err instanceof ApiError
					? err.message
					: 'Rekap kelas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(from, to);
	});
</script>

{#if forbidden}
	<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-10">
		<Empty.Header>
			<Empty.Media variant="icon">
				<IconLock stroke={2} />
			</Empty.Media>
			<Empty.Title>Akses terbatas</Empty.Title>
			<Empty.Description>
				Kamu tidak memiliki izin untuk melihat rekap jurnal kelas.
			</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button variant="outline" href="/journals">Kembali ke jurnal saya</Button>
		</Empty.Content>
	</Empty.Root>
{:else if error}
	<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-10">
		<Empty.Header>
			<Empty.Title>Rekap gagal dimuat</Empty.Title>
			<Empty.Description>{error}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button variant="outline" onclick={() => void load(from, to)}>
				Coba lagi
			</Button>
		</Empty.Content>
	</Empty.Root>
{:else}
	<div class="flex flex-col gap-6">
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			{#if loading}
				{#each [0, 1, 2, 3] as i (i)}
					<Skeleton class="h-26 rounded-2xl" />
				{/each}
			{:else if data}
				<Card.Root>
					<Card.Header class="pb-1">
						<Card.Description>Rata-rata kelas</Card.Description>
						<Card.Title class="font-display text-3xl font-bold tabular-nums">
							{data.summary.averageScore}
						</Card.Title>
					</Card.Header>
					<Card.Content class="text-muted-foreground text-xs tabular-nums">
						{data.studentCount} siswa · {data.daysCount} hari
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header class="pb-1">
						<Card.Description>Hari tuntas</Card.Description>
						<Card.Title
							class="font-display text-3xl font-bold text-success-ink tabular-nums"
						>
							{data.summary.completedDays}
						</Card.Title>
					</Card.Header>
					<Card.Content class="text-muted-foreground text-xs">
						Total catatan sempurna
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header class="pb-1">
						<Card.Description>Terlambat</Card.Description>
						<Card.Title
							class="font-display text-3xl font-bold text-warning-ink tabular-nums"
						>
							{data.summary.lateCount}
						</Card.Title>
					</Card.Header>
					<Card.Content class="text-muted-foreground text-xs">
						Absen melewati batas
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header class="pb-1">
						<Card.Description>Perlu perhatian</Card.Description>
						<Card.Title
							class="font-display text-3xl font-bold text-danger-ink tabular-nums"
						>
							{data.summary.needAttentionCount}
						</Card.Title>
					</Card.Header>
					<Card.Content class="text-muted-foreground text-xs">
						Siswa dengan skor rendah
					</Card.Content>
				</Card.Root>
			{/if}
		</div>

		<div class="grid gap-6 lg:grid-cols-2">
			<Card.Root>
				<Card.Header>
					<Card.Title class="font-display text-lg font-bold">
						Rata-rata per modul
					</Card.Title>
					<Card.Description>
						Diambil langsung dari agregasi server ({from} s.d. {to}).
					</Card.Description>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					{#if loading}
						{#each [0, 1, 2, 3] as i (i)}
							<Skeleton class="h-8 rounded-lg" />
						{/each}
					{:else}
						{#each moduleAverages as mod (mod.label)}
							<div class="flex flex-col gap-1.5">
								<div class="flex items-center justify-between text-sm">
									<span class="font-semibold text-foreground">{mod.label}</span>
									<span class="text-muted-foreground font-bold tabular-nums">
										{mod.value}
									</span>
								</div>
								<Progress
									value={Math.min(40, mod.value)}
									max={40}
									class="h-2.5"
								/>
							</div>
						{/each}
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title class="font-display text-lg font-bold">
						Distribusi skor siswa
					</Card.Title>
					<Card.Description>
						Sebaran rata-rata harian seluruh siswa.
					</Card.Description>
				</Card.Header>
				<Card.Content>
					{#if loading}
						<Skeleton class="h-44 rounded-xl" />
					{:else if data}
						<div class="grid h-44 grid-cols-5 items-end gap-3 pt-4">
							{#each renderedBuckets as bucket (bucket.label)}
								<div
									class="flex h-full flex-col items-center justify-end gap-1.5"
								>
									<span class="text-xs font-bold text-foreground tabular-nums">
										{bucket.count}
									</span>
									<div
										class="bg-muted flex h-28 w-full items-end overflow-hidden rounded-xl border-2 border-border"
									>
										<div
											class="bg-brand w-full rounded-t-md transition-[height] duration-300"
											style={`height: ${bucket.heightPct}%`}
										></div>
									</div>
									<span
										class="text-muted-foreground text-[11px] font-semibold tabular-nums"
									>
										{bucket.label}
									</span>
								</div>
							{/each}
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>

		<Card.Root>
			<Card.Header class="flex flex-wrap items-center justify-between gap-3">
				<div>
					<Card.Title class="font-display text-lg font-bold">
						Daftar siswa
					</Card.Title>
					<Card.Description>
						{loading
							? 'Memuat daftar siswa...'
							: `${filteredStudents.length} dari ${data?.studentCount ?? 0} siswa`}
					</Card.Description>
				</div>

				<InputGroup.Root class="w-full sm:w-64">
					<InputGroup.Addon>
						<IconSearch class="size-4 text-muted-foreground" stroke={2} />
					</InputGroup.Addon>
					<InputGroup.Input
						placeholder="Cari nama atau username..."
						bind:value={search}
					/>
				</InputGroup.Root>
			</Card.Header>

			<Card.Content class="p-0">
				{#if loading}
					<div class="flex flex-col gap-2 p-5">
						{#each [0, 1, 2, 3, 4] as i (i)}
							<Skeleton class="h-12 w-full rounded-xl" />
						{/each}
					</div>
				{:else if filteredStudents.length === 0}
					<div class="text-muted-foreground py-10 text-center text-sm">
						Tidak ada siswa yang cocok dengan pencarian.
					</div>
				{:else}
					<div class="overflow-x-auto">
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head class="pl-5">Siswa</Table.Head>
									<Table.Head class="text-right">Rata-rata</Table.Head>
									<Table.Head class="text-right">Sempurna</Table.Head>
									<Table.Head class="text-right">Terlambat</Table.Head>
									<Table.Head class="text-right">Absen</Table.Head>
									<Table.Head class="text-right">Streak</Table.Head>
									<Table.Head class="pr-5 text-right">Aksi</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each filteredStudents as row (row.user.id)}
									<Table.Row>
										<Table.Cell class="pl-5">
											<a
												href={`/users/${row.user.username}`}
												class="flex items-center gap-2.5 hover:underline"
											>
												<UserAvatar
													name={row.user.displayName}
													src={row.user.avatarUrl}
													size="sm"
													class="size-8"
												/>
												<div class="min-w-0">
													<p
														class="truncate text-sm font-semibold text-foreground"
													>
														{row.user.displayName}
													</p>
													<p class="text-muted-foreground truncate text-xs">
														@{row.user.username}
													</p>
												</div>
											</a>
										</Table.Cell>
										<Table.Cell class="text-right">
											<Badge
												variant={row.averageScore >= 80
													? 'success'
													: row.averageScore >= 50
														? 'secondary'
														: 'warning'}
												class="tabular-nums"
											>
												{row.averageScore}
											</Badge>
										</Table.Cell>
										<Table.Cell class="text-right font-semibold tabular-nums">
											{row.perfectDays}
										</Table.Cell>
										<Table.Cell class="text-right tabular-nums">
											{row.lateCount}
										</Table.Cell>
										<Table.Cell class="text-right tabular-nums">
											{row.absentCount}
										</Table.Cell>
										<Table.Cell class="text-right tabular-nums">
											{row.maxStreak}
										</Table.Cell>
										<Table.Cell class="pr-5 text-right">
											<Button
												variant="outline"
												size="xs"
												onclick={() => (selectedStudent = row)}
											>
												Detail
											</Button>
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>

	<StudentJournalSheet bind:student={selectedStudent} {from} {to} />
{/if}
