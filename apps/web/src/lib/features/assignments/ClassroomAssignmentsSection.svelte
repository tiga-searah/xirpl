<script lang="ts">
	import IconBrandGoogle from '@tabler/icons-svelte-runes/icons/brand-google';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import IconPaperclip from '@tabler/icons-svelte-runes/icons/paperclip';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import type { ClassroomFeedData } from './types.js';

	const CACHE_KEY = 'classroom-feed-cache-v1';

	const auth = getAuthContext();

	let feed = $state<ClassroomFeedData | null>(null);
	let loading = $state(true);
	let refreshing = $state(false);
	let error = $state<string | null>(null);

	function readClientCache(): ClassroomFeedData | null {
		if (typeof sessionStorage === 'undefined' || !auth.user?.id) return null;
		try {
			const raw = sessionStorage.getItem(`${CACHE_KEY}:${auth.user.id}`);
			if (!raw) return null;
			return JSON.parse(raw) as ClassroomFeedData;
		} catch {
			return null;
		}
	}

	function writeClientCache(data: ClassroomFeedData) {
		if (typeof sessionStorage === 'undefined' || !auth.user?.id) return;
		try {
			sessionStorage.setItem(
				`${CACHE_KEY}:${auth.user.id}`,
				JSON.stringify(data),
			);
		} catch {
			// Ignore quota/storage errors.
		}
	}

	async function load(force = false) {
		if (force) {
			refreshing = true;
		} else if (!feed) {
			loading = true;
		}
		error = null;
		try {
			const response = await api.assignments.classroom.get({
				query: force ? { refresh: true } : {},
			});
			const next = unwrapApi(response).data as ClassroomFeedData;
			feed = next;
			if (next.status === 'ok') {
				writeClientCache(next);
			}
			if (force && next.status === 'ok') {
				toast.success('Data Classroom diperbarui.');
			} else if (force && next.message) {
				toast.error(next.message);
			}
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Tugas Classroom belum bisa dimuat.';
		} finally {
			loading = false;
			refreshing = false;
		}
	}

	onMount(() => {
		const cached = readClientCache();
		if (cached) {
			feed = cached;
			loading = false;
		}
		void load(false);
	});
</script>

<section class="flex flex-col gap-4">
	<div class="flex items-start justify-between gap-3">
		<SectionHeader
			title="Google Classroom"
			desc="Daftar tugas aktif langsung dari Classroom (hanya lihat)."
		/>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="outline"
						size="icon"
						class="shrink-0"
						disabled={refreshing || loading}
						aria-label="Muat ulang Classroom"
						onclick={() => void load(true)}
					>
						{#if refreshing}
							<Spinner />
						{:else}
							<IconRefresh />
						{/if}
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>Muat ulang Classroom</Tooltip.Content>
		</Tooltip.Root>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={() => void load(true)}>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && !feed}
		<div class="flex flex-col gap-3">
			<Skeleton class="h-20 w-full rounded-2xl" />
			<Skeleton class="h-20 w-full rounded-2xl" />
		</div>
	{:else if feed && feed.status !== 'ok'}
		<Empty.Root class="rounded-xl border border-dashed border-border py-8">
			<Empty.Header>
				<Empty.Media variant="icon"><IconBrandGoogle /></Empty.Media>
				<Empty.Title>
					{feed.status === 'no_oauth'
						? 'Akun Google belum terhubung'
						: feed.status === 'forbidden'
							? 'Akses Classroom belum diizinkan'
							: 'Gagal memuat Classroom'}
				</Empty.Title>
				<Empty.Description>
					{feed.message ??
						'Masuk dengan Google dan izinkan akses Classroom untuk melihat tugas aktif.'}
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else if (feed?.items.length ?? 0) === 0}
		<Empty.Root class="rounded-xl border border-dashed border-border py-8">
			<Empty.Header>
				<Empty.Media variant="icon"><IconBrandGoogle /></Empty.Media>
				<Empty.Title>Belum ada tugas Classroom</Empty.Title>
				<Empty.Description>
					Tidak ada tugas aktif di kelas Google Classroom milikmu saat ini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else if feed}
		<div class="divide-y divide-border border-y border-border">
			{#each feed.items as item (`${item.classroomCourseId}:${item.classroomItemId}`)}
				<article
					class="flex flex-col gap-3 px-2 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-start sm:justify-between"
				>
					<div class="min-w-0 flex-1">
						<div class="flex min-w-0 flex-wrap items-center gap-2">
							<p
								class="font-display min-w-0 max-w-full truncate text-base font-semibold text-foreground"
							>
								{item.title}
							</p>
							{#if item.viewMode === 'student'}
								{#if item.myStatus === 'done'}
									<Badge variant="success" class="shrink-0"> Diserahkan </Badge>
								{:else}
									<Badge variant="secondary" class="shrink-0">Belum</Badge>
								{/if}
								{#if item.xpEarned > 0}
									<Badge variant="outline" class="shrink-0 tabular-nums">
										+{item.xpEarned} XP
									</Badge>
								{/if}
							{:else if item.completion}
								<Badge variant="secondary" class="shrink-0 tabular-nums">
									{item.completion.doneCount}/{item.completion.totalCount}
									selesai
								</Badge>
							{/if}
						</div>

						<p class="text-muted-foreground mt-1 text-sm tabular-nums">
							<span>{item.courseName}</span>
							·
							{#if item.deadline}
								Tenggat {formatWibShortDate(item.deadline)} ·
								{formatWibTime(item.deadline)}
							{:else}
								Tanpa tenggat waktu
							{/if}
						</p>

						{#if item.description}
							<p class="text-muted-foreground mt-1.5 line-clamp-2 text-sm">
								{item.description}
							</p>
						{/if}

						{#if item.attachments.length > 0}
							<div class="mt-2 flex flex-wrap gap-1.5">
								{#each item.attachments as attachment (attachment.url)}
									<a
										href={attachment.url}
										target="_blank"
										rel="noreferrer"
										class="inline-flex max-w-56 items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
									>
										<IconPaperclip class="size-3.5 shrink-0" />
										<span class="truncate">{attachment.title}</span>
									</a>
								{/each}
							</div>
						{/if}
					</div>

					<div class="flex shrink-0 items-center gap-2 sm:pt-0.5">
						<Button
							variant="outline"
							size="sm"
							href={item.classroomUrl}
							target="_blank"
							rel="noreferrer"
						>
							<IconExternalLink data-icon="inline-start" />
							Buka Classroom
						</Button>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</section>
