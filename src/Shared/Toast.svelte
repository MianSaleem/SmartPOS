<style>
.toast {
  transform-origin: bottom center;
  transition:
    transform 300ms ease,
    opacity 300ms ease,
    height 300ms ease;
}
ol {
  transition: height 300ms ease;
}
</style>

<script>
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

// Stacked toasts: newest in front, up to VISIBLE peeking behind it; hovering (or focusing) fans them out and pauses timers.
const VISIBLE = 3;
const PEEK = 10;
const GAP = 12;
const SCALE_STEP = 0.05;

let expanded = false;
let heights = {};

$: list = [...$notifications].reverse();
$: if (!list.length) expanded = false;
$: frontHeight = heights[list[0]?.id] || 0;
$: offsets = list.reduce((acc, n, i) => [...acc, i ? acc[i - 1] + (heights[list[i - 1].id] || 0) + GAP : 0], []);
$: stackHeight = expanded
  ? (offsets[list.length - 1] || 0) + (heights[list[list.length - 1]?.id] || 0)
  : frontHeight + PEEK * (Math.min(list.length, VISIBLE) - 1);

// Everything it reads is passed in so Svelte re-runs it when any of it changes.
function toastStyle(i, id, count, expanded, heights, frontHeight, offsets) {
  const own = heights[id] || 0;
  if (expanded) {
    return `z-index:${count - i}; transform:translateY(${offsets[i]}px); ${own ? `height:${own}px;` : ''}`;
  }
  const depth = Math.min(i, VISIBLE - 1);
  const height = i ? frontHeight : own;
  return `z-index:${count - i}; transform:translateY(${depth * PEEK}px) scale(${1 - depth * SCALE_STEP});
    opacity:${i < VISIBLE ? 1 : 0}; ${height ? `height:${height}px;` : ''}`;
}

function expand() {
  expanded = true;
  notifications.pause();
}

function collapse(e) {
  if (e?.type == 'focusout' && e.currentTarget.contains(e.relatedTarget)) return;
  expanded = false;
  notifications.resume();
}
</script>

{#if $notifications && $notifications.length}
  <div
    aria-live="assertive"
    class="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 py-6 sm:justify-end sm:p-6 print:hidden"
  >
    <ol
      class="pointer-events-auto relative mt-6 w-full max-w-xs lg:max-w-sm"
      style="height:{stackHeight}px"
      on:mouseenter={expand}
      on:mouseleave={collapse}
      on:focusin={expand}
      on:focusout={collapse}
    >
      {#each list as notification, i (notification.id)}
        <li
          in:fly|global={{ y: -20 }}
          out:fly|global={{ x: 30 }}
          class="toast absolute inset-x-0 top-0 {themes[notification.type]} overflow-hidden rounded-lg shadow-lg"
          class:pointer-events-none={!expanded && i >= VISIBLE}
          style={toastStyle(i, notification.id, list.length, expanded, heights, frontHeight, offsets)}
          aria-hidden={!expanded && i >= VISIBLE}
        >
          <div
            class="p-4 transition-opacity duration-200"
            class:opacity-0={!expanded && i > 0}
            bind:clientHeight={heights[notification.id]}
          >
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
        </li>
      {/each}
    </ol>
  </div>
{/if}
