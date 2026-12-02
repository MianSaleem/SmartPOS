<script>
export let icon = 'sales';
export let main = '1,200';
export let sub = '12 Sales';
export let bg = 'bg-indigo-600';
</script>

<div class="flex w-16 shrink-0 items-center justify-center {bg} text-sm font-medium text-white ltr:rounded-l-md rtl:rounded-r-md">
  {#if icon == 'sales'}
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
    </svg>
  {:else if icon == 'purchases'}
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
      ></path>
    </svg>
  {:else if icon == 'expenses'}
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
      ></path>
    </svg>
  {:else if icon == 'payments'}
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      ></path>
    </svg>
  {/if}
</div>
<div
  class="border-dark-200 dark:bg-dark-900 flex flex-1 items-center justify-between truncate border-t border-b bg-white ltr:rounded-r-md ltr:border-r rtl:rounded-l-md rtl:border-l dark:border-transparent"
>
  <div class="flex-1 truncate px-4 py-2 text-sm">
    <span class="text-dark-900 dark:text-dark-100 hover:text-dark-600 font-medium">{main}</span>
    <p class="text-dark-500 dark:text-dark-400">{sub}</p>
  </div>
</div>
