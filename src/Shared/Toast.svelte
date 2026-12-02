<script>
import { flip } from 'svelte/animate';
import { fly } from 'svelte/transition';

import { _ } from '@app/i18n';
import { notifications } from '@stores/Notifications';

export let themes = {
  error: 'bg-error-200 text-error-800 dark:bg-error-600 dark:text-error-100',
  success: 'bg-green-200 text-green-800 dark:bg-green-600 dark:text-green-100',
  warning: 'bg-yellow-200 text-yellow-800 dark:bg-yellow-600 dark:text-yellow-100',
  info: 'bg-primary-200 text-primary-800 dark:bg-primary-600 dark:text-primary-100',
  default: 'bg-dark-200 text-dark-800 dark:bg-dark-600 dark:text-dark-100',
};
</script>

{#if $notifications && $notifications.length}
  <div aria-live="assertive" class="pointer-events-none fixed inset-0 z-50 flex items-end px-4 py-6 sm:items-start sm:p-6 print:hidden">
    <div class="mt-6 flex w-full flex-col items-center space-y-4 sm:items-end">
      {#each $notifications as notification (notification.id)}
        <div
          animate:flip
          transition:fly|global={{ x: 30 }}
          class="w-full max-w-xs lg:max-w-sm {themes[notification.type]} pointer-events-auto overflow-hidden rounded-lg shadow-lg"
        >
          <div class="p-4">
            <div class="flex items-start">
              <div class="shrink-0">
                {#if notification.type == 'success'}
                  <svg
                    class="h-6 w-6"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                {:else if notification.type == 'error'}
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                {:else}
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                {/if}
              </div>
              <div class="w-0 flex-1 pt-0.5 ltr:ml-3 rtl:mr-3">
                {#if notification.title}
                  <p class="text-sm font-medium">
                    {notification.title}
                  </p>
                {/if}
                {#if notification.body}
                  <p class="mt-1 text-sm">
                    {notification.body}
                  </p>
                {/if}
              </div>
              <div class="flex shrink-0 ltr:ml-4 rtl:mr-4">
                <button
                  on:click={() => notifications.hide(notification.id)}
                  class="text-dark-400 hover:text-dark-500 dark:text-dark-300 dark:hover:text-dark-100 focus:ring-primary-500 inline-flex rounded-md focus:ring-2 focus:ring-offset-0 focus:outline-hidden"
                >
                  <span class="sr-only">{$_('Close')}</span>
                  <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fill-rule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clip-rule="evenodd"
                    ></path>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>
{/if}
