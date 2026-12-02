<script>
import { _ } from '@app/i18n';
import { fly } from 'svelte/transition';

let copied = false;
export let text = null;

async function copyText() {
  if (text) {
    let c = await navigator.clipboard.writeText(text);
    copied = true;
    setTimeout(() => (copied = false), 1000);
  }
}
</script>

<button on:click={() => copyText()} class="relative flex items-center focus:ring-0">
  <slot />
  {#if copied}
    <span
      transition:fly|global={{ duration: 200, x: -25, delay: 50 }}
      class="dark:bg-dark-700 absolute left-full rounded-sm bg-white px-1 py-px text-xs ltr:ml-2 rtl:mr-2"
    >
      {$_('Copied')}
    </span>
  {/if}
</button>
