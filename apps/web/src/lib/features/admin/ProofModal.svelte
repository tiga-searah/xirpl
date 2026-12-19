<script lang="ts">
import IconX from '@tabler/icons-svelte-runes/icons/x';
import { fileUrl } from '#lib/client/api.ts';

let {
  proof,
  onClose,
}: {
  proof: { label: string; filename: string } | null;
  onClose: () => void;
} = $props();

let imgError = $state(false);

const imageUrl = $derived(proof ? fileUrl(proof.filename) : '');

$effect(() => {
  void proof?.filename;
  imgError = false;
});

$effect(() => {
  if (!proof || typeof window === 'undefined') return;
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
});
</script>

{#if proof}
  <div
    role="presentation"
    class="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/70 p-4 backdrop-blur-sm"
    onmousedown={onClose}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Bukti ${proof.label}`}
      tabindex="-1"
      class="border-border bg-card duo-card relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl"
      onmousedown={(event) => event.stopPropagation()}
    >
      <div class="flex items-center justify-between border-b border-border px-4 py-3 dark:border-border">
        <h3 class="font-semibold text-foreground dark:text-foreground">
          Bukti {proof.label}
        </h3>
        <button
          type="button"
          aria-label="Tutup bukti"
          onclick={onClose}
          class="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground dark:hover:bg-secondary dark:hover:text-foreground"
        >
          <IconX class="size-6" />
        </button>
      </div>
      <div class="flex max-h-[calc(90vh-4rem)] flex-col items-center gap-2 overflow-auto bg-secondary p-3 dark:bg-card">
        {#if imgError}
          <div class="flex flex-col items-center gap-3">
            <p class="text-sm text-muted-foreground">
              Gambar gagal dimuat
            </p>
            <a
              href={imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="text-muted-foreground hover:text-foreground text-xs font-medium underline underline-offset-2"
            >
              Buka di tab baru
            </a>
          </div>
        {:else}
          <img
            src={imageUrl}
            alt={`Bukti ${proof.label}`}
            onerror={() => {
              imgError = true;
            }}
            class="h-auto w-auto max-h-[calc(90vh-6rem)] max-w-full rounded-lg object-contain"
          />
        {/if}
      </div>
    </div>
  </div>
{/if}
