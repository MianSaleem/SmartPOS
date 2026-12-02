<script lang="ts">
import { expoOut } from 'svelte/easing';
import { fade } from 'svelte/transition';
import { afterUpdate, tick, createEventDispatcher } from 'svelte';

import { _ } from '@app/i18n';
import { _showingDropdown } from '@stores/AppState';

export let ddReset = false;
export let closeable = false;
export let cancelText = 'Cancel';
export let confirmText = 'Confirm';

let showDialog = false;
let callback = { func: null, args: null };

afterUpdate(() => {
  let btn = document.getElementById('confirm-button');
  if (btn) btn.focus();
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

function action() {
  showDialog = false;
  callback['func'](...callback['args']);
}

function confirm(func, ...args) {
  callback = { func, args };
  showDialog = true;
}

const dispatch = createEventDispatcher();
const closeEvent = () => dispatch('close');

async function close() {
  if (ddReset && document.getElementById('listings')) {
    let sp = $_showingDropdown.sp;
    _showingDropdown.update(d => ({ ...d, showing: false, sp: 0 }));
    await tick();
    document.getElementById('listings').scrollTop = sp;
  }
  showDialog = false;
  closeEvent();
}

const handle_keydown = e => {
  if (e.key === 'Escape') {
    showDialog = false;
    return;
  }
};
</script>

<slot confirm={confirm} />
<svelte:window on:keydown={handle_keydown} />

{#if showDialog}
  <div class="fixed inset-0 z-40 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
    <div class="flex min-h-screen items-end justify-center px-4 pt-4 pb-20 text-center sm:block sm:p-0">
      <!-- Backdrop: mouse-only dismissal; keyboard users close with Escape (handle_keydown) -->
      <div
        role="presentation"
        on:click={close}
        transition:fade|global={{ duration: 200 }}
        class="bg-dark-500/50 fixed inset-0 backdrop-blur-sm transition-opacity"
      ></div>

      <span class="hidden sm:inline-block sm:h-screen sm:align-middle" aria-hidden="true">&#8203;</span>

      <div
        in:zoom|global={{ duration: 500 }}
        out:fade|global={{ duration: 200 }}
        class="dark:bg-dark-900 relative z-10 inline-block max-w-sm overflow-hidden rounded-lg bg-white px-4 pt-5 pb-4 text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:p-6 sm:align-middle ltr:text-left rtl:text-right"
      >
        {#if closeable}
          <div class="absolute top-0 right-0 hidden pt-4 sm:block ltr:pr-4 rtl:pl-4">
            <button
              type="button"
              on:click={close}
              class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden"
            >
              <span class="sr-only">
                {$_('Close')}
              </span>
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

        <div class="flex items-start">
          <div class="bg-error-100 dark:bg-error-600 mx-0 flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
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
          <div class="mt-0 ltr:ml-4 rtl:mr-4">
            <h3 class="text-dark-900 dark:text-dark-100 text-lg leading-6 font-medium" id="modal-title">
              <slot name="title">
                {$_('Are you sure you want to perform this action?')}
              </slot>
            </h3>
            <div class="mt-2">
              <p class="text-dark-500 dark:text-dark-400 dark:text-dark-400 text-sm">
                <slot name="description">
                  {$_('This action can not be undone!')}
                </slot>
              </p>
            </div>
          </div>
        </div>

        <div class="mt-5 flex flex-row-reverse gap-2">
          <button type="button" on:click={action} class="btn-danger" id="confirm-button">
            <slot name="confirm">
              {confirmText}
            </slot>
          </button>
          <button type="button" on:click={close} class="btn-secondary">
            <slot name="cancel">
              {cancelText}
            </slot>
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
