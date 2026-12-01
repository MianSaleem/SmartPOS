<script lang="ts">
import { _app_settings } from '@stores/AppData';

// Object URL for the company's uploaded logo; revoked when the logo changes or the screen unmounts.
let companyLogo = $state<string | null>(null);
$effect(() => {
  const blob = $_app_settings?.company ? $_app_settings.logo : null;
  if (!blob) {
    companyLogo = null;
    return;
  }
  const url = URL.createObjectURL(blob);
  companyLogo = url;
  return () => URL.revokeObjectURL(url);
});
</script>

<div class="mb-6 flex flex-col items-center gap-4 select-none">
  <!-- Dark-ink assets on the light theme, light-ink assets on the dark theme (same as the sidebar) -->
  <img src="/icon-dark.png" alt="" class="block dark:hidden h-16 w-16" draggable="false" />
  <img src="/icon.png" alt="" class="hidden dark:block h-16 w-16" draggable="false" />
  <img src={window.app_logo.light} alt={window.app_title} class="block dark:hidden h-8 w-auto" draggable="false" />
  <img src={window.app_logo.dark} alt={window.app_title} class="hidden dark:block h-8 w-auto" draggable="false" />

  {#if $_app_settings?.company}
    {#if companyLogo}
      <div class="logo mx-auto rounded-md overflow-hidden">
        <img src={companyLogo} alt={$_app_settings.company} class="w-full max-h-full max-w-full" />
      </div>
    {:else}
      <span class="text-xl font-bold text-dark-800 dark:text-dark-100">{$_app_settings.company}</span>
    {/if}
  {/if}
</div>
