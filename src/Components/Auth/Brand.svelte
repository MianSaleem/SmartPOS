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
  <img src="/icon-dark.png" alt="" class="block h-16 w-16 dark:hidden" draggable="false" />
  <img src="/icon.png" alt="" class="hidden h-16 w-16 dark:block" draggable="false" />
  <img src={window.app_logo.light} alt={window.app_title} class="block h-8 w-auto dark:hidden" draggable="false" />
  <img src={window.app_logo.dark} alt={window.app_title} class="hidden h-8 w-auto dark:block" draggable="false" />

  {#if $_app_settings?.company}
    {#if companyLogo}
      <div class="logo mx-auto overflow-hidden rounded-md">
        <img src={companyLogo} alt={$_app_settings.company} class="max-h-full w-full max-w-full" />
      </div>
    {:else}
      <span class="text-dark-800 dark:text-dark-100 text-xl font-bold">{$_app_settings.company}</span>
    {/if}
  {/if}
</div>
