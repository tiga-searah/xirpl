<script lang="ts">
let {
  label,
  value,
}: {
  label: string;
  value: string;
} = $props();
</script>

<div class="flex items-center justify-between gap-3">
  <dt class="text-muted-foreground">{label}</dt>
  <dd class="truncate font-medium text-foreground dark:text-foreground">
    {value}
  </dd>
</div>
