<script lang="ts">
	import IconDeviceDesktop from '@tabler/icons-svelte-runes/icons/device-desktop';
	import IconDeviceMobile from '@tabler/icons-svelte-runes/icons/device-mobile';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	export interface SessionRow {
		id: string;
		ip: string | null;
		userAgent: string | null;
		expiresAt: Date | string;
		refreshedAt: Date | string | null;
		lastUsedAt: Date | string | null;
		createdAt: Date | string;
		isCurrent: boolean;
	}

	let {
		sessions,
		loading = false,
		error = null,
		busyId = null,
		revokingAll = false,
		allowRevokeCurrent = false,
		onRevoke,
		onRevokeAll,
		onRetry,
	}: {
		sessions: SessionRow[];
		loading?: boolean;
		error?: string | null;
		busyId?: string | null;
		revokingAll?: boolean;
		allowRevokeCurrent?: boolean;
		onRevoke: (sessionId: string) => void;
		onRevokeAll?: () => void;
		onRetry: () => void;
	} = $props();

	const dtFormatter = new Intl.DateTimeFormat('id-ID', {
		dateStyle: 'medium',
		timeStyle: 'short',
	});

	function isMobileUa(ua: string | null): boolean {
		if (!ua) return false;
		return /android|iphone|ipad|mobile/i.test(ua);
	}

	function parseDeviceLabel(ua: string | null): string {
		if (!ua) return 'Perangkat tidak dikenal';
		let browser = 'Browser';
		if (/edg/i.test(ua)) browser = 'Edge';
		else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
		else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
		else if (/safari/i.test(ua)) browser = 'Safari';
		else if (/curl/i.test(ua)) browser = 'cURL';

		let os = '';
		if (/android/i.test(ua)) os = 'Android';
		else if (/iphone/i.test(ua)) os = 'iPhone';
		else if (/ipad/i.test(ua)) os = 'iPad';
		else if (/windows/i.test(ua)) os = 'Windows';
		else if (/mac os/i.test(ua)) os = 'macOS';
		else if (/linux/i.test(ua)) os = 'Linux';

		return os ? `${browser} · ${os}` : browser;
	}

	function formatTime(value: Date | string | null): string {
		if (!value) return '—';
		const date = value instanceof Date ? value : new Date(value);
		return Number.isNaN(date.getTime()) ? '—' : dtFormatter.format(date);
	}
</script>

{#if error}
	<Alert.Root variant="destructive">
		<Alert.Description
			class="flex flex-wrap items-center justify-between gap-2"
		>
			<span>{error}</span>
			<Button variant="outline" size="sm" onclick={onRetry}>Coba lagi</Button>
		</Alert.Description>
	</Alert.Root>
{:else if loading && sessions.length === 0}
	<div class="flex flex-col gap-3">
		{#each [1, 2, 3] as row (row)}
			<Skeleton class="h-18 w-full rounded-xl" />
		{/each}
	</div>
{:else if sessions.length === 0}
	<Empty.Root class="border-y border-dashed border-border py-10">
		<Empty.Header>
			<Empty.Media variant="icon">
				<IconDeviceDesktop stroke={2} />
			</Empty.Media>
			<Empty.Title>Tidak ada sesi aktif</Empty.Title>
			<Empty.Description>
				Belum ada perangkat yang sedang masuk ke akun ini.
			</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	<div class="flex flex-col gap-3">
		{#if onRevokeAll && sessions.length > 0}
			<div class="flex items-center justify-between gap-2">
				<p class="text-xs font-medium text-muted-foreground tabular-nums">
					{sessions.length} sesi aktif
				</p>
				<Button
					variant="ghost"
					size="sm"
					class="text-destructive hover:text-destructive"
					disabled={revokingAll}
					onclick={onRevokeAll}
				>
					{#if revokingAll}
						<Spinner data-icon="inline-start" />
					{/if}
					Cabut semua sesi
				</Button>
			</div>
		{/if}

		<ul
			class="anim-stagger divide-y divide-border rounded-xl border border-border bg-card"
		>
			{#each sessions as session (session.id)}
				<li
					class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
				>
					<div class="flex min-w-0 items-center gap-3">
						<span
							class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
						>
							{#if isMobileUa(session.userAgent)}
								<IconDeviceMobile
									class="size-5"
									stroke={1.75}
									aria-hidden="true"
								/>
							{:else}
								<IconDeviceDesktop
									class="size-5"
									stroke={1.75}
									aria-hidden="true"
								/>
							{/if}
						</span>
						<div class="min-w-0">
							<div class="flex flex-wrap items-center gap-2">
								<p class="truncate text-sm font-semibold text-foreground">
									{parseDeviceLabel(session.userAgent)}
								</p>
								{#if session.isCurrent}
									<Badge variant="default">Perangkat ini</Badge>
								{/if}
							</div>
							<p class="text-xs text-muted-foreground">
								{#if session.ip}
									{session.ip} ·
								{/if}
								Terakhir aktif:
								{formatTime(session.lastUsedAt ?? session.createdAt)}
							</p>
						</div>
					</div>

					{#if !session.isCurrent || allowRevokeCurrent}
						<Button
							variant="ghost"
							size="sm"
							class="shrink-0 text-destructive hover:text-destructive"
							disabled={busyId === session.id || revokingAll}
							onclick={() => onRevoke(session.id)}
						>
							{#if busyId === session.id}
								<Spinner data-icon="inline-start" />
							{:else}
								<IconTrash
									data-icon="inline-start"
									class="size-4"
									stroke={1.75}
								/>
							{/if}
							Cabut
						</Button>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
{/if}
