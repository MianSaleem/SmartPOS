<script>
import { onMount } from 'svelte';

import { fly } from 'svelte/transition';

let show = false;
export let title = '';
export let tipClasses = '';
export let placement = 'top';
export let parentWidth = 'w-full';
let posClasses = 'bottom-full left-1/2 -translate-x-1/2';

onMount(() => {
  if (placement == 'bottom') {
    posClasses = 'top-full left-1/2 -translate-x-1/2';
  } else if (placement == 'left') {
    posClasses = 'top-1/2 right-full -translate-y-1/2';
  } else if (placement == 'right') {
    posClasses = 'top-1/2 left-full -translate-y-1/2';
  } else {
    posClasses = 'bottom-full left-1/2 -translate-x-1/2';
  }
});
</script>

<div
  role="presentation"
  class="relative {parentWidth}"
  on:click={() => (show = false)}
  on:mouseenter={() => (show = true)}
  on:mouseleave={() => (show = false)}
>
  <slot />
  {#if show}
    <div
      transition:fly|global={{ duration: 200, y: 15 }}
      class="bg-dark-300 dark:bg-dark-700 absolute z-20 mb-1 inline-block max-w-xs rounded-sm p-1 text-center shadow-lg {tipClasses} {posClasses}"
    >
      <span class="inline-block">{title}</span>
    </div>
  {/if}
</div>
