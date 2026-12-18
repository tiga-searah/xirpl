<script lang="ts">
import { fileUrl } from '#lib/client/api.ts';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '#lib/components/ui/avatar/index.ts';
import { cn } from '#lib/utils.ts';

let {
  name,
  avatarUrl = null,
  class: className = '',
}: {
  name: string;
  /** Student profile URL/photo from `GET /users/students`. */
  avatarUrl?: string | null;
  class?: string;
} = $props();

const initials = (raw: string) =>
  raw.split(/\s+/).filter(Boolean)[0]?.charAt(0).toUpperCase() ?? '';
</script>

<Avatar
  class={cn(
    'after:border-brand-navy/20 dark:after:border-border',
    className,
  )}
>
  {#if avatarUrl}
    <AvatarImage
      src={fileUrl(avatarUrl)}
      alt={`Avatar ${name}`}
      loading="lazy"
    />
  {/if}
  <AvatarFallback
    class={cn(
      'bg-white font-semibold text-brand-blue dark:bg-secondary',
      className,
    )}
  >
    {initials(name)}
  </AvatarFallback>
</Avatar>
