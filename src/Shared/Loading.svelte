<script lang="ts">
// export let loading = true;
export let message = '';
export let imageOnly = false;
export let height = 'h-full';
export let size = 'w-12 h-12';
export let fullscreen = false;
</script>

{#if imageOnly}
  <svg width="64" height="64" fill="none" viewBox="0 0 16 16" class="animate-spin {size}">
    <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-opacity="0.25" stroke-width="2" vector-effect="non-scaling-stroke"></circle>
    <path d="M15 8a7.002 7.002 0 00-7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"
    ></path>
  </svg>
{:else}
  <div
    class="bg-dark-50 dark:bg-dark-800 bg-opacity-40 w-full flex flex-col items-center justify-center {height} {fullscreen
      ? 'fixed inset-0 z-40 min-h-screen'
      : ''}">
    <!-- <div class="loader {size}"></div> -->
    <svg width="64" height="64" fill="none" viewBox="0 0 16 16" class="animate-spin {size}">
      <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-opacity="0.25" stroke-width="2" vector-effect="non-scaling-stroke"></circle>
      <path d="M15 8a7.002 7.002 0 00-7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"
      ></path>
    </svg>
    {#if message}
      <div class="mt-6 max-w-sm text-center">
        {message}
      </div>
    {/if}
  </div>
{/if}
