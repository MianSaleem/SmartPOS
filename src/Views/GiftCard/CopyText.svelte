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

<button on:click="{() => copyText()}" class="focus:ring-0 relative flex items-center">
  <slot />
  {#if copied}
    <span
      transition:fly|global="{{ duration: 200, x: -25, delay: 50 }}"
      class="absolute left-full text-xs ltr:ml-2 rtl:mr-2 py-px px-1 bg-white dark:bg-dark-700 rounded-sm">{$_('Copied')}</span>
  {/if}
</button>
