<script lang="ts" context="module">
// Open modals, innermost last. A modal can open another one (e.g. Payment → Add Customer); only the
// top one may react to Escape/Tab, and the page stays locked until the last one closes.
const openModals: object[] = [];
</script>

<script lang="ts">
import { fade } from 'svelte/transition';
import { expoOut } from 'svelte/easing';
import { createEventDispatcher, onDestroy, onMount } from 'svelte';

import { _ } from '@app/i18n';

let modal;
export let backdrop = true;
export let closeable = true;
export let maxWidth = 'max-w-md';
const close = () => dispatch('close');
const dispatch = createEventDispatcher();

const self = {};
const isTop = () => openModals[openModals.length - 1] === self;

onMount(() => {
  openModals.push(self);
  document.body.classList.add('modal-open');
});

onDestroy(() => {
  const i = openModals.indexOf(self);
  if (i !== -1) openModals.splice(i, 1);
  if (!openModals.length) {
    document.body.classList.remove('modal-open');
  }
});

function zoom(node, { duration }) {
  return {
    duration,
    css: t => {
      const eased = expoOut(t);
      return `transform: scale(${eased});`;
    },
  };
}

const handle_keydown = e => {
  if (!isTop()) return;

  if (e.key === 'Escape') {
    close();
    return;
  }

  if (e.key === 'Tab') {
    // trap focus
    const nodes = modal.querySelectorAll('*');
    const tabbable = Array.from(nodes).filter(n => n.tabIndex >= 0);

    let index = tabbable.indexOf(document.activeElement);
    if (index === -1 && e.shiftKey) index = 0;

    index += tabbable.length + (e.shiftKey ? -1 : 1);
    index %= tabbable.length;

    tabbable[index].focus();
    e.preventDefault();
  }
};

const previously_focused = typeof document !== 'undefined' && document.activeElement;

if (previously_focused) {
  onDestroy(() => {
    previously_focused.focus();
  });
}
</script>

<svelte:window on:keydown={handle_keydown} />

<div
  bind:this={modal}
  class="modal fixed top-(--titlebar-height) right-0 bottom-0 left-0 z-40 overflow-y-auto print:static print:top-0 print:block print:h-full print:max-h-full print:w-full print:max-w-full print:overflow-auto print:bg-white print:shadow-none"
  aria-labelledby="modal-title"
  role="dialog"
  aria-modal="true"
>
  <div
    class="modal-overlay text-center print:block print:h-full print:max-h-full print:w-full print:max-w-full print:overflow-auto print:bg-white print:shadow-none print:dark:bg-white"
    style="height: calc(100vh - var(--titlebar-height));"
  >
    <div
      transition:fade|global={{ duration: 200 }}
      on:click={() => (backdrop ? close() : '')}
      class="bg-dark-500/50 fixed top-(--titlebar-height) right-0 bottom-0 left-0 z-0 backdrop-blur-sm transition-opacity print:hidden"
      aria-hidden="true"
    ></div>

    <span aria-hidden="true" class="hidden align-middle md:inline-block print:hidden" style="height: calc(100vh - var(--titlebar-height));">
      &#8203;
    </span>

    <div
      in:zoom|global={{ duration: 400 }}
      out:fade|global={{ duration: 200 }}
      class="dark:bg-dark-900 relative z-10 my-6 inline-block w-full rounded-lg bg-white p-6 text-left align-middle shadow-xl transition-all print:dark:bg-white {maxWidth} ltr:text-left rtl:text-right print:m-0 print:block print:h-full print:max-h-full print:w-full print:max-w-full print:overflow-auto print:bg-white print:p-0 print:shadow-none"
    >
      {#if closeable}
        <div class="t absolute top-0 block pt-4 ltr:right-0 ltr:pr-4 rtl:left-0 rtl:pl-4 print:m-0 print:p-0">
          <button
            type="button"
            on:click={close}
            class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden print:dark:bg-white"
          >
            <span class="sr-only">{$_('Close')}</span>
            <svg
              class="h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      {/if}
      <slot>
        <div class="flex items-start">
          <div class="bg-error-100 dark:bg-error-600 mx-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:mx-0">
            <svg
              class="text-error-600 dark:text-error-200 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              ></path>
            </svg>
          </div>
          <div class="mt-0 text-left ltr:ml-4 rtl:mr-4">
            <h3 class="text-dark-900 dark:text-dark-100 text-lg leading-6 font-medium" id="modal-title">
              {$_('Deactivate account')}
            </h3>
            <div class="mt-2">
              <p class="text-dark-500 dark:text-dark-400 dark:text-dark-400 text-sm">
                {$_(
                  'Are you sure you want to deactivate your account? All of your data will be permanently removed from our servers forever. This action cannot be undone.'
                )}
              </p>
            </div>
          </div>
        </div>
      </slot>
      {#if $$slots.footer}
        <slot name="footer">
          <div class="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              class="bg-error-600 hover:bg-error-700 focus:ring-error-500 inline-flex w-full justify-center rounded-md border border-transparent px-4 py-2 text-base font-medium text-white shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden sm:w-auto sm:text-sm ltr:sm:ml-3 rtl:sm:mr-3 print:shadow-none"
            >
              {$_('Deactivate')}
            </button>
            <button
              on:click={close}
              type="button"
              class="border-dark-300 dark:bg-dark-800 text-dark-700 dark:text-dark-300 hover:text-dark-500 dark:hover:bg-dark-700 focus:ring-primary-500 sm:mt--primary-uto mt-3 inline-flex w-full justify-center rounded-md border bg-white px-4 py-2 text-base font-medium shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden sm:text-sm dark:border-transparent print:shadow-none print:dark:bg-white"
            >
              {$_('Cancel')}
            </button>
          </div>
        </slot>
      {/if}
    </div>
    <div></div>
  </div>
</div>
