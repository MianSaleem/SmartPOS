<script lang="ts">
export let value;
</script>

{#if value}
  <svg xmlns="http://www.w3.org/2000/svg" class="mx-auto h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
  </svg>
{:else}
  <svg xmlns="http://www.w3.org/2000/svg" class="text-error-500 mx-auto h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
  </svg>
{/if}
