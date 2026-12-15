<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import { page } from '$app/state';
import { enhancedImage } from '#lib/assets/images.ts';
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

function handleLogin() {
  const target = page.url.searchParams.get('r') || '/';
  const redirectTo = encodeURIComponent(
    `/callback?redirect=${encodeURIComponent(target)}`,
  );
  window.location.href = `${API_URL}/auth/oauth2?redirect_to=${redirectTo}`;
}
</script>

<header class="absolute top-5 flex scale-110 items-center gap-2 lg:scale-120">
  <img src="/favicon.ico" alt="Logo" width="35" height="35" />
  <h1 class="font-display text-brand-navy text-xl font-extrabold uppercase dark:text-white">
    {SITE_NAME}
  </h1>
</header>
<!-- w-[min(88vw,20rem)]: on small screens the card shrinks instead of overflowing; scale-120 used to make it 384px, wider than a 320px viewport -->
<Card class="border-border duo-card w-[min(88vw,20rem)] scale-100 rounded-3xl lg:scale-120">
  <CardHeader>
    <CardTitle class="text-lg font-extrabold">
      Login ke {SITE_NAME}
    </CardTitle>
    <CardDescription class="font-medium">
      Dapatkan akses fitur khusus kelas.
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
        <AvatarImage src={enhancedImage('/images/google_icon.webp').img.src} alt="" />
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
