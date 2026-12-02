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
  <div class="fixed z-40 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
    <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
      <!-- Backdrop: mouse-only dismissal; keyboard users close with Escape (handle_keydown) -->
      <div
        role="presentation"
        on:click={close}
        transition:fade|global={{ duration: 200 }}
        class="fixed inset-0 bg-dark-500/50 backdrop-blur-sm transition-opacity"
      ></div>

      <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

      <div
        in:zoom|global={{ duration: 500 }}
        out:fade|global={{ duration: 200 }}
        class="inline-block align-bottom bg-white dark:bg-dark-900 rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl relative z-10 transition-all sm:my-8 sm:align-middle max-w-sm sm:w-full sm:p-6 ltr:text-left rtl:text-right"
      >
        {#if closeable}
          <div class="hidden sm:block absolute top-0 right-0 pt-4 ltr:pr-4 rtl:pl-4">
            <button
              type="button"
              on:click={close}
              class="bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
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
          <div class="shrink-0 flex items-center justify-center rounded-full bg-error-100 dark:bg-error-600 mx-0 h-10 w-10">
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
          <div class="mt-0 ltr:ml-4 rtl:mr-4">
            <h3 class="text-lg leading-6 font-medium text-dark-900 dark:text-dark-100" id="modal-title">
              <slot name="title">
                {$_('Are you sure you want to perform this action?')}
              </slot>
            </h3>
            <div class="mt-2">
              <p class="text-sm text-dark-500 dark:text-dark-400 dark:text-dark-400">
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
