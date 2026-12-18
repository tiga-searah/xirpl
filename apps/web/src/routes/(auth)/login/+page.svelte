<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import { assetImage } from '#lib/assets/images.ts';
import { API_URL } from '#lib/client/api.ts';
import { Avatar, AvatarImage } from '#lib/components/ui/avatar/index.ts';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#lib/components/ui/card/index.ts';
import { page } from '$app/state';

function handleLogin() {
  const target = page.url.searchParams.get('r') || '/';
  const redirectTo = encodeURIComponent(
    `/callback?redirect=${encodeURIComponent(target)}`,
  );
  window.location.href = `${API_URL}/auth/oauth2?redirect_to=${redirectTo}`;
}
</script>

<header class="absolute top-5 flex items-center gap-2.5">
  <img src="/favicon.ico" alt="Logo" width="38" height="38" />
  <h1 class="font-display text-brand-navy text-2xl font-semibold dark:text-white">
    {SITE_NAME}
  </h1>
</header>
<Card class="border-border duo-card w-[min(88vw,24rem)] rounded-2xl">
  <CardHeader>
    <CardTitle class="text-lg font-semibold">
      Login ke {SITE_NAME}
    </CardTitle>
    <CardDescription class="font-medium">
      Dapatkan akses fitur khusus kelas
    </CardDescription>
  </CardHeader>
  <CardContent>
    <Button
      variant="secondary"
      class="h-11 w-full rounded-2xl"
      pointer
      onclick={handleLogin}
    >
      <Avatar class="size-5">
        <AvatarImage src={assetImage('/images/google_icon.webp')} alt="" />
      </Avatar>
      <p>Lanjutkan dengan Google</p>
    </Button>
    <p class="mt-1 text-xs">
      *Pastikan untuk menggunakan akun sekolah
    </p>
  </CardContent>
  <CardFooter>
    <p class="text-muted-foreground text-xs">
      Dengan melanjutkan, pastikan kamu menyetujui
      <a href="/guideline/privacy-police" class="underline">
        persyaratan pengguna
      </a>
      dan
      <a href="/guideline/terms-of-service" class="underline">
        ketentuan layanan
      </a>
      kami.
    </p>
  </CardFooter>
</Card>
