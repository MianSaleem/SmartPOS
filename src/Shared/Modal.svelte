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
  class="modal fixed z-40 top-(--titlebar-height) left-0 right-0 bottom-0 overflow-y-auto print:static print:block print:bg-white print:shadow-none print:w-full print:h-full print:max-w-full print:max-h-full print:overflow-auto print:top-0"
  aria-labelledby="modal-title"
  role="dialog"
  aria-modal="true"
>
  <div
    class="modal-overlay text-center print:block print:bg-white print:dark:bg-white print:shadow-none print:w-full print:h-full print:max-w-full print:max-h-full print:overflow-auto"
    style="height: calc(100vh - var(--titlebar-height));"
  >
    <div
      transition:fade|global={{ duration: 200 }}
      on:click={() => (backdrop ? close() : '')}
      class="print:hidden fixed z-0 top-(--titlebar-height) left-0 right-0 bottom-0 bg-dark-500/50 backdrop-blur-sm transition-opacity"
      aria-hidden="true"
    ></div>

    <span aria-hidden="true" class="print:hidden hidden md:inline-block align-middle" style="height: calc(100vh - var(--titlebar-height));">
      &#8203;
    </span>

    <div
      in:zoom|global={{ duration: 400 }}
      out:fade|global={{ duration: 200 }}
      class="inline-block bg-white dark:bg-dark-900 print:dark:bg-white rounded-lg text-left shadow-xl relative z-10 transition-all align-middle w-full my-6 p-6 {maxWidth} print:block print:bg-white print:shadow-none print:w-full print:h-full print:max-w-full print:max-h-full print:overflow-auto ltr:text-left rtl:text-right print:m-0 print:p-0"
    >
      {#if closeable}
        <div class="block absolute top-0 rtl:left-0 ltr:right-0 t pt-4 ltr:pr-4 rtl:pl-4 print:m-0 print:p-0">
          <button
            type="button"
            on:click={close}
            class="print:hidden bg-white dark:bg-dark-900 print:dark:bg-white rounded-md text-dark-400 hover:text-dark-500 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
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
          <div class="mx-auto shrink-0 flex items-center justify-center rounded-full bg-error-100 dark:bg-error-600 sm:mx-0 h-10 w-10">
            <svg
              class="h-6 w-6 text-error-600 dark:text-error-200"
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
          <div class="mt-0 ltr:ml-4 rtl:mr-4 text-left">
            <h3 class="text-lg leading-6 font-medium text-dark-900 dark:text-dark-100" id="modal-title">
              {$_('Deactivate account')}
            </h3>
            <div class="mt-2">
              <p class="text-sm text-dark-500 dark:text-dark-400 dark:text-dark-400">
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
              class="w-full inline-flex justify-center rounded-md border border-transparent shadow-xs print:shadow-none px-4 py-2 bg-error-600 text-base font-medium text-white hover:bg-error-700 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-500 ltr:sm:ml-3 rtl:sm:mr-3 sm:w-auto sm:text-sm"
            >
              {$_('Deactivate')}
            </button>
            <button
              on:click={close}
              type="button"
              class="mt-3 w-full inline-flex justify-center rounded-md border border-dark-300 shadow-xs print:shadow-none px-4 py-2 bg-white dark:bg-dark-800 print:dark:bg-white dark:border-transparent text-base font-medium text-dark-700 dark:text-dark-300 hover:text-dark-500 dark:hover:bg-dark-700 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500 sm:mt--primary-uto sm:text-sm"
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
