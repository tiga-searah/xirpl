<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import { page } from '$app/state';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#lib/components/ui/card/index.ts';

const COPY: Record<string, string> = {
  NOT_ALLOWED:
    'Akun Google kamu belum terdaftar sebagai anggota kelas. Daftar dulu lewat admin, lalu coba masuk lagi.',
};

const code = $derived(page.url.searchParams.get('code') ?? '');
</script>

<Card class="border-border duo-card w-[min(88vw,24rem)] rounded-3xl">
  <CardHeader>
    <CardTitle class="text-lg font-extrabold">
      Gagal masuk ke {SITE_NAME}
    </CardTitle>
    <CardDescription class="font-medium">
      {COPY[code] ?? 'Terjadi kesalahan saat memproses login kamu.'}
    </CardDescription>
  </CardHeader>
  <CardContent>
    <Button variant="special" pointer class="w-full" href="/">
      Ke beranda
    </Button>
  </CardContent>
</Card>
