<script lang="ts">
// Tauri
import { error } from '@tauri-apps/plugin-log';
import { exit } from '@tauri-apps/plugin-process';
import { listen } from '@tauri-apps/api/event';
import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';

import { fly } from 'svelte/transition';
import { onMount, onDestroy, tick } from 'svelte';

import { _ } from '@app/i18n';
import Loading from '@shared/Loading.svelte';
import { _state, _win } from '@stores/AppState';
import { _app_settings } from '@app/Stores/AppData';
import { format_date, format_number, format_quantity } from '@helpers/helpers';
// getCurrentWebviewWindow() throws outside Tauri (e.g. `pnpm dev` in a browser)
const appWindow = isTauri() ? getCurrentWebviewWindow() : null;

let itemDiv;
let topView;
let unlisten;
let bottomView;
let user = null;
let order = null;
let customer = null;
let loading = false;
let orderItemsHeight = 200;

onMount(async () => {
  adjustHeight();
  window.addEventListener('resize', adjustHeight);
  unlisten = await listen('order_updated', event => {
    adjustHeight();
    let res = JSON.parse(event.payload);
    user = res.user;
    order = res.order;
    customer = res.customer;
    // console.log(res);
  }).catch(error);
});

onDestroy(() => {
  unlisten();
  window.removeEventListener('resize', adjustHeight);
});

async function adjustHeight() {
  topView = document.getElementById('topView')?.getBoundingClientRect();
  bottomView = document.getElementById('bottomView')?.getBoundingClientRect();
  if (window && topView && bottomView) {
    let wh = window.innerHeight;
    orderItemsHeight = wh - topView.height - bottomView.height;
  }
  await tick();
  if (itemDiv) {
    itemDiv.style.height = orderItemsHeight + 'px';
    itemDiv.scrollTop = itemDiv.scrollHeight + 500;
  }
}

async function close() {
  await appWindow?.close();
}
</script>

<div class="group/main w-full fixed inset-0 z-99 h-screen bg-white dark:bg-dark-800 overflow-hidden">
  <!-- <div class="group/main w-full fixed inset-0 z-99 h-screen bg-white dark:bg-dark-800 overflow-hidden pt-8"> -->
  <!-- <div class="group w-full bg-white select-none fixed top-0 z-50 print:hidden h-8">
    <div class="flex items-center justify-between bg-white dark:bg-black text-dark-900 dark:text-dark-200 h-8">
      <div
        data-tauri-drag-region
        style="-webkit-app-region: drag"
        class="cursor-default select-none px-3 text-sm antialiased tracking-wider w-full flex-1 text-center">
        {$_('Customer View')}
      </div>
      <button
        on:click="{() => close()}"
        class="w-10 h-8 text-white dark:text-black flex items-center justify-center hover:text-white dark:hover:text-white hover:bg-error-600  group-hover:text-white dark:group-hover:text-white group-hover/main:text-white dark:group-hover/main:text-white group-hover:bg-error-600 focus:outline-hidden focus:ring-0">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
  </div> -->

  {#if !loading && order}
    <div id="topView" class="relative z-20 text-sm bg-dark-100 dark:bg-dark-900">
      <div class="flex items-start justify-between gap-6">
        <div class="px-2 pt-2 pb-1 flex rounded-md">{$_('Date')}: {format_date(order.date)}</div>
        <div class="px-2 pt-2 pb-1 flex rounded-md">{$_('Reference')}: {order.order_ref}</div>
      </div>

      <div class="px-2 py-1 flex flex-wrap gap-x-1 rounded-md">
        {$_('Customer')}: <span class="font-medium">{customer?.name || ''}</span>
        {#if customer?.company}<span class="text-dark-500 dark:text-dark-400">({customer.company})</span>{/if}
      </div>
      <div class="px-2 pt-1 pb-2 flex rounded-md">{$_('Serving by')}: {user ? user.name : ''}</div>
    </div>
    <div bind:this={itemDiv} class="overflow-y-auto bg-white dark:bg-dark-800">
      <div class="relative w-full border-t border-b dark:border-dark-700">
        <div
          class="sticky z-10 top-0 p-2 border-t border-b dark:border-dark-700 bg-dark-100 dark:bg-dark-700 w-full flex items-stretch gap-x-2"
        >
          <div class="w-full flex items-center">{$_('Description')}</div>
          <div class="flex-none w-16 flex items-center justify-centertext-center">
            {$_('Price')}
          </div>
          <div class="flex-none w-20 text-center">
            {$_('Qty')}
          </div>
          <div class="flex-none w-16 text-center">{$_('Subtotal')}</div>
        </div>

        <div class="w-full divide-y divide-dark-200 dark:divide-dark-700">
          {#if order.items && order.items.length}
            {#each order.items as item, i}
              <div transition:fly|global={{ duration: 200, y: -25 }} class="p-2 w-full flex items-stretch gap-x-2">
                <div class="w-full flex items-center pl-px">
                  {item.name}
                </div>
                <div class="flex-none w-16 h-8 flex items-center justify-end text-right">
                  {format_number(item.unit_price)}
                </div>
                <div class="flex-none w-16 h-8 flex items-center justify-end text-right">{format_quantity(item.quantity)}</div>
                <div class="flex-none w-16 h-8 flex items-center justify-end text-right">{format_number(item.total)}</div>
              </div>
            {/each}
          {:else}
            <h1
              class="w-full bg-white dark:bg-dark-800 text-center px-4 py-8 -mb-px text-lg font-extralight text-dark-500 dark:text-dark-400"
            >
              {$_('Order is empty!')}<br />
              {$_('Please add at least one item.')}
            </h1>
          {/if}
        </div>
      </div>
    </div>
    <div id="bottomView" class="absolute bottom-0 w-full flex flex-col bg-dark-100 dark:bg-dark-900">
      <div class="w-full px-2 py-1 flex items-center justify-between border-t dark:border-dark-700">
        <span>{$_('Total')}</span>
        <span class="ltr:text-right rtl:text-left">{format_number(order?.grand_total)}</span>
      </div>
      {#if order?.total_discount_amount}
        <div class="w-full px-2 py-1 flex items-center justify-between border-t dark:border-dark-700">
          <span>{$_('Discount')}</span>
          <span class="ltr:text-right rtl:text-left">{format_number(order?.total_discount_amount)}</span>
        </div>
      {/if}
      <div class="w-full px-2 py-1 flex items-center justify-between border-t dark:border-dark-700">
        <span>{$_('Tax')}</span>
        <span class="ltr:text-right rtl:text-left">{format_number(order?.total_tax_amount)}</span>
      </div>
      <div class="w-full px-2 py-1.5 flex items-center justify-between border-t dark:border-dark-700">
        <span>{$_('Total')}</span>
        <span class="ltr:text-right rtl:text-left">{format_number(order?.grand_total)}</span>
      </div>
    </div>
  {:else}
    <div class="w-full h-full flex flex-col items-center justify-center">
      <h1 class="text-xl font-extralight text-dark-500 dark:text-dark-400">{$_('Waiting')}...</h1>
    </div>
  {/if}
</div>
