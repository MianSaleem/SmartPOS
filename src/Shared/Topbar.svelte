<script lang="ts">
// Tauri
import { invoke } from '@tauri-apps/api/core';
import { WebviewWindow } from '@tauri-apps/api/webviewWindow';

import { fly } from 'svelte/transition';
import { link, push } from 'svelte-spa-router';
import { onMount, createEventDispatcher, tick } from 'svelte';

import { _ } from '@app/i18n';
import { _sale } from '@stores/Sale';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { _product } from '@stores/Product';
import Select from '@shared/Select.svelte';
import { _customer } from '@stores/Customer';
import { _purchase } from '@stores/Purchase';
import { shortcut } from '@helpers/shortcut';
import Loading from '@shared/Loading.svelte';
import { _state, _win } from '@stores/AppState';
import AutoComplete from '@shared/AutoComplete.svelte';
import { clickOutside } from '@app/Helpers/clickOutside';
import { _register, _open_register } from '@stores/Register';
import CloseRegister from '@views/Register/CloseRegister.svelte';
import { _order_data, _order_event, _order_open_event, _order_change_event } from '@stores/OrderData';

const dispatch = createEventDispatcher();

// let user: any;
let query = null;
let loading = false;
let showModal = false;
let showShorcuts = false;
let showUserMenu = false;
let showOrderMenu = false;
let showCreateMenu = false;
let showReportsMenu = false;
let showRegisterDetails = false;
let hideFromStaff = [
  '/purchases/add',
  '/products/add',
  '/suppliers?add=yes',
  '/categories?add=yes',
  '/units?add=yes',
  '/taxes?add=yes',
  '/keepings/add',
];
let alerts = { items: 0, sales: 0, purchases: 0, customers: 0 };
let createMenus = [
  {
    label: $_('New Sale'),
    link: '/sales/add',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>',
  },
  {
    label: $_('New Purchase'),
    link: '/purchases/add',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" ></path> </svg>',
  },
  {
    label: $_('New Payment'),
    link: '/payments?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>',
  },
  {
    label: $_('New Expense'),
    link: '/expenses?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>',
  },
  {
    label: $_('New House Keeping'),
    link: '/keepings/add',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clip-rule="evenodd"></path></svg>',
  },
  {
    label: $_('New Product'),
    link: '/products/add',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm2 2V5h1v1H5zM3 13a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm2 2v-1h1v1H5zM13 3a1 1 0 00-1 1v3a1 1 0 001 1h3a1 1 0 001-1V4a1 1 0 00-1-1h-3zm1 2v1h1V5h-1z" clip-rule="evenodd"></path><path d="M11 4a1 1 0 10-2 0v1a1 1 0 002 0V4zM10 7a1 1 0 011 1v1h2a1 1 0 110 2h-3a1 1 0 01-1-1V8a1 1 0 011-1zM16 9a1 1 0 100 2 1 1 0 000-2zM9 13a1 1 0 011-1h1a1 1 0 110 2v2a1 1 0 11-2 0v-3zM7 11a1 1 0 100-2H4a1 1 0 100 2h3zM17 13a1 1 0 01-1 1h-2a1 1 0 110-2h2a1 1 0 011 1zM16 17a1 1 0 100-2h-3a1 1 0 100 2h3z"></path></svg>',
  },
  {
    label: $_('New Customer'),
    link: '/customers?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>',
  },
  {
    label: $_('New Supplier'),
    link: '/suppliers?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>',
  },
  {
    label: $_('New Gift Card'),
    link: '/gift_cards?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"></path></svg>',
  },
  {
    label: $_('New Category'),
    link: '/categories?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path></svg>',
  },
  {
    label: $_('New Unit'),
    link: '/units?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.649 3.084A1 1 0 015.163 4.4 13.95 13.95 0 004 10c0 1.993.416 3.886 1.164 5.6a1 1 0 01-1.832.8A15.95 15.95 0 012 10c0-2.274.475-4.44 1.332-6.4a1 1 0 011.317-.516zM12.96 7a3 3 0 00-2.342 1.126l-.328.41-.111-.279A2 2 0 008.323 7H8a1 1 0 000 2h.323l.532 1.33-1.035 1.295a1 1 0 01-.781.375H7a1 1 0 100 2h.039a3 3 0 002.342-1.126l.328-.41.111.279A2 2 0 0011.677 14H12a1 1 0 100-2h-.323l-.532-1.33 1.035-1.295A1 1 0 0112.961 9H13a1 1 0 100-2h-.039zm1.874-2.6a1 1 0 011.833-.8A15.95 15.95 0 0118 10c0 2.274-.475 4.44-1.332 6.4a1 1 0 11-1.832-.8A13.949 13.949 0 0016 10c0-1.993-.416-3.886-1.165-5.6z" clip-rule="evenodd"></path></svg>',
  },
  {
    label: $_('New Tax'),
    link: '/taxes?add=yes',
    icon: '<svg class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z"></path></svg>',
  },
];
let adminCreateMenus = [
  {
    label: $_('New User'),
    link: '/users?add=yes',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="text-dark-400 group-hover:text-dark-500 shrink-0 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>',
  },
];

onMount(async () => {
  if (!sessionStorage.getItem('logged_user')) {
    setTimeout(() => push('/login'), 10);
  }
  if (!$AppUser.admin && !$AppUser.manager) {
    createMenus = createMenus.filter(m => !hideFromStaff.includes(m.link));
  }
  await tick();
  setTimeout(() => {
    if (document.getElementById('product-search')) {
      document.getElementById('product-search').focus();
    }
  }, 250);
});

async function updateOrder(event) {
  _order_event.update(() => event);
}

async function searchProducts(q: string) {
  return await _product.$searchProducts(q);
}

async function openBill() {
  let title = $_('Customer View');
  let dark = document.documentElement.classList.contains('dark');
  await invoke('open_bill', { title, dark }).catch();
  // await invoke('hide_cw_menu').catch();

  let webview = await WebviewWindow.getByLabel('customer_view');
  if (webview) {
    await webview.unminimize();
    await webview.show();
    // destroy() closes without re-emitting close-requested (close() would loop back here)
    webview.listen('tauri://close-requested', async () => {
      await webview.destroy();
    });
  }
}

function signout() {
  localStorage.removeItem('logged_user');
  sessionStorage.removeItem('logged_user');
  // AppUser.signout();
  AppUser.update(() => null);
  setTimeout(() => push('/login'), 10);
}

function toggleOrder() {
  _order_data.update(data => ({ ...data, showOrder: !data.showOrder }));
}

async function showAlerts() {
  loading = true;
  showModal = true;
  alerts.items = await _product.$getLowStock(true);
  alerts.customers = await _customer.$getOverdue(true);
  alerts.sales = await _sale.$getFrom(null, null, $AppUser, true);
  alerts.purchases = await _purchase.$getFrom(null, null, $AppUser, true);
  loading = false;
}

function closeCreateMenu() {
  showCreateMenu = false;
}

function closeUserMenu() {
  showUserMenu = false;
}

function closeReportsMenu() {
  showReportsMenu = false;
}

function changeOrder(id) {
  _order_change_event.update(() => id);
  showOrderMenu = false;
}

function openNewOrder() {
  _order_open_event.update(() => true);
  showOrderMenu = false;
}

function goTo(p) {
  showModal = false;
  push(p);
}

function openRegisterDetails() {
  if ($_open_register) {
    showRegisterDetails = true;
  }
}

async function onRegisterDetailsClosed() {
  showRegisterDetails = false;
  await _register.$getOpen();
}
</script>

<nav class="border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:hidden print:dark:hidden">
  <div class="w-full px-4 sm:px-6">
    <div class="flex-1 flex items-center justify-between h-16">
      <div class="flex-1 flex items-center justify-start h-16">
        {#if !$_order_data?.showSearch}
          <a
            use:link
            href="/pos"
            use:shortcut={{ alt: true, code: 'KeyP' }}
            class="ltr:mr-2 rtl:ml-2 p-2 rounded-md text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300"
          >
            <span class="sr-only">{$_('Point of Sale')}</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              ></path>
            </svg>
          </a>
        {/if}

        {#if !$_order_data?.showSearch}
          <div class="relative" use:clickOutside on:click_outside={closeCreateMenu}>
            <div class="flex items-center justify-center h-16">
              <button
                type="button"
                on:click={() => (showCreateMenu = true)}
                class="inline-flex justify-center w-full rounded-md p-2 text-sm font-medium {showCreateMenu
                  ? 'bg-white dark:bg-dark-700'
                  : ''}"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="-ltr:ml-1 rtl:mr-1 h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                </svg>
                {$_('Add')}
              </button>
            </div>
            {#if showCreateMenu}
              <div
                transition:fly|global={{ y: 20, duration: 200 }}
                class="z-20 ltr:origin-top-left rtl:origin-top-right absolute ltr:left-0 rtl:right-0 max-w-60 whitespace-nowrap rounded-md shadow-lg bg-white dark:bg-dark-700 border border-dark-200 dark:border-dark-600 divide-y divide-dark-200 dark:divide-dark-600"
              >
                <div class="py-1" role="none">
                  {#each createMenus as menu}
                    <a
                      use:link
                      href={menu.link}
                      on:click={() => (showCreateMenu = false)}
                      class="group hover:bg-dark-50 dark:hover:bg-dark-800 flex items-center gap-3 px-4 py-2 text-sm"
                    >
                      {@html menu.icon}
                      {menu.label}
                    </a>
                  {/each}
                </div>

                {#if $AppUser.admin}
                  <div class="py-1" role="none">
                    {#each adminCreateMenus as menu}
                      <a
                        use:link
                        href={menu.link}
                        on:click={() => (showCreateMenu = false)}
                        class="group hover:bg-dark-50 dark:hover:bg-dark-800 flex items-center gap-3 px-4 py-2 text-sm"
                      >
                        {@html menu.icon}
                        {menu.label}
                      </a>
                    {/each}
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        {/if}

        {#if $_order_data?.showSearch}
          <div class="relative" use:clickOutside on:click_outside={() => (showOrderMenu = false)}>
            <div class="flex items-center justify-center h-16">
              <button
                type="button"
                on:click={() => (showOrderMenu = true)}
                class="inline-flex justify-center w-full rounded-md pr-2 py-2 text-sm font-medium {showOrderMenu
                  ? 'bg-white dark:bg-dark-700'
                  : ''}"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="ltr:mr-2 rtl:ml-2 h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM14 11a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0v-1h-1a1 1 0 110-2h1v-1a1 1 0 011-1z"
                  ></path>
                </svg>
                {$_('Orders')}
              </button>
            </div>
            {#if showOrderMenu}
              <div
                transition:fly|global={{ y: 20, duration: 200 }}
                class="z-20 ltr:origin-top-left rtl:origin-top-right absolute ltr:left-0 rtl:right-0 w-56 rounded-md shadow-lg bg-white dark:bg-dark-700 border border-dark-200 dark:border-dark-600 divide-y divide-dark-200 dark:divide-dark-600"
              >
                <div class="py-1" role="none">
                  <div class="overflow-y-auto" style="max-height: 400px;">
                    {#each $_order_data.orders as order}
                      {#if $_order_data.oId == order.order_id}
                        <span
                          class="w-full bg-dark-50 dark:bg-dark-800 flex items-start justify-start ltr:text-left rtl:text-right px-4 py-2 text-sm"
                        >
                          <span class="shrink-0 flex items-center justify-center h-5 w-5 -ltr:ml-1 rtl:mr-1">
                            <span class="bg-green-400 inline-block h-2 w-2 rounded-md"></span>
                          </span>
                          <div class="w-full">
                            {#if order.order_ref}
                              <div>
                                <span class="text-dark-500 dark:text-dark-400">{$_('Ref')}:</span>
                                {order.order_ref}
                              </div>
                            {/if}
                            <div class="text-xs text-center text-dark-600 dark:text-dark-400 ltr:-ml-6 rtl:-mr-6">
                              {order.order_id.substr(-20)}
                            </div>
                          </div>
                        </span>
                      {:else}
                        <button
                          on:click={() => changeOrder(order.order_id)}
                          class="w-full group hover:bg-dark-50 dark:hover:bg-dark-800 flex items-start justify-start ltr:text-left rtl:text-right px-4 py-2 text-sm focus:outline-hidden"
                        >
                          <span class="shrink-0 flex items-center justify-center h-5 w-5 -ltr:ml-1 rtl:mr-1">
                            <span class="bg-yellow-400 inline-block h-2 w-2 rounded-md"></span>
                          </span>
                          <div class="w-full">
                            {#if order.order_ref}
                              <div>
                                <span class="text-dark-500 dark:text-dark-400">{$_('Ref')}:</span>
                                {order.order_ref}
                              </div>
                            {/if}
                            <div class="text-xs text-center text-dark-600 dark:text-dark-400 ltr:-ml-6 rtl:-mr-6">
                              {order.order_id.substr(-20)}
                            </div>
                          </div>
                        </button>
                      {/if}
                    {/each}
                  </div>
                  <div class="border-b dark:border-dark-600 my-1"></div>
                  <button
                    on:click={() => openNewOrder()}
                    class="w-full group hover:bg-dark-50 dark:hover:bg-dark-800 flex items-center px-4 py-2 text-sm focus:outline-hidden"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      class="-ltr:ml-1 rtl:mr-1 h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                    </svg>
                    {$_('Open New Order')}
                  </button>
                </div>
              </div>
            {/if}
          </div>
          <div class="hidden flex-1 md:flex justify-center lg:justify-start">
            <div id="pos-product-search" class="w-full max-w-lg px-2 sm:px-6">
              <label for="product-search" class="sr-only">{$_('Search product')}</label>
              <AutoComplete
                labelKey="name"
                id="product-search"
                hideEmptyState={true}
                on:select={updateOrder}
                loadOptions={searchProducts}
                placeholder={$_('Scan barcode or type to search product')}
              />
            </div>
          </div>
        {/if}
      </div>

      <div class="ltr:ml-6 rtl:mr-6 flex items-center gap-3">
        {#if $_order_data?.showSearch}
          <span
            transition:fly|global={{ y: -20, duration: 200, delay: 200 }}
            class="hidden lg:flex rounded-md border dark:border-dark-600 px-2 py-1 text-sm font-bold text-dark-500 dark:text-dark-400"
          >
            {$_order_data.orders.find(o => o.order_id == $_order_data.oId)?.order_ref || ''}
          </span>
        {/if}

        <!-- Register Details Button -->
        {#if $_order_data?.showSearch && $_open_register}
          <button
            type="button"
            on:click={openRegisterDetails}
            transition:fly|global={{ y: -20, duration: 200 }}
            class="flex items-center gap-1.5 px-2 py-0.5 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/30 text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="size-6" viewBox="0 0 20 20">
              <path
                fill="currentColor"
                d="M7.16 3a2 2 0 0 0-1.736 1.008l-1.16 2.03A2 2 0 0 0 4 7.032V9a1 1 0 0 0 1 1h.071l-.716 2.007A1.5 1.5 0 0 0 3 13.5v2A1.5 1.5 0 0 0 4.5 17h11a1.5 1.5 0 0 0 1.5-1.5v-2a1.5 1.5 0 0 0-1.355-1.493L14.93 10H15a1 1 0 0 0 1-1V7.031a2 2 0 0 0-.264-.992l-1.16-2.031A2 2 0 0 0 12.839 3zm7.412 6l-.715-2H15v2zm-1.777-2l1.786 5H5.419l1.786-5zM6.143 7l-.714 2H5V7zM8.5 14h3a.5.5 0 0 1 0 1h-3a.5.5 0 0 1 0-1"
              ></path>
            </svg>
            <!-- <span class="hidden sm:inline">{$_('Register Open')}</span> -->
          </button>
        {/if}

        <button
          type="button"
          on:click={() => (showShorcuts = true)}
          use:shortcut={{ control: true, shift: true, code: 'KeyZ' }}
          class="hidden lg:flex p-1 rounded-md text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300"
        >
          <span class="sr-only">{$_('App shortcuts')}</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
            ></path>
          </svg>
        </button>

        {#if $_win.is_tauri}
          <button
            type="button"
            on:click={() => openBill()}
            use:shortcut={{ control: true, shift: true, code: 'KeyB' }}
            class="hidden lg:flex p-1 rounded-md text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300"
          >
            <span class="sr-only">{$_('Customer View')}</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              ></path>
            </svg>
          </button>
        {/if}

        <button
          type="button"
          on:click={() => showAlerts()}
          use:shortcut={{ control: true, shift: true, code: 'KeyA' }}
          class="{$_order_data?.showSearch
            ? 'hidden md:flex'
            : ''} ltr:text-left rtl:text-right p-1 rounded-md text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300 relative z-0"
        >
          <span class="sr-only">{$_('App alerts')}</span>
          <!-- animate-ping -->
          <!-- <span class="z-0 absolute inset-0 mt-1 ltr:ml-1 rtl:mr-1 inline-flex rounded-md bg-error-400 opacity-75 h-6 w-6 animate-ping"></span> -->
          <span class="z-10 absolute inset-0 inline-flex rounded-md bg-dark-50 dark:bg-dark-900 h-8 w-8 items-center justify-center">
            <svg
              class="h-6 w-6"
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
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              ></path>
            </svg>
          </span>
          <div class="h-6 w-6"></div>
        </button>

        {#if $AppUser.admin || $AppUser.manager}
          <!-- Reports dropdown -->
          <div class="{$_order_data?.showSearch ? 'hidden md:block' : ''} relative" use:clickOutside on:click_outside={closeReportsMenu}>
            <div class="flex items-center justify-center h-16">
              <button
                type="button"
                on:click={() => (showReportsMenu = true)}
                class="p-1 rounded-md text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300 {showReportsMenu
                  ? 'bg-white dark:bg-dark-700'
                  : ''}"
              >
                <span class="sr-only">{$_('Open reports menu')}</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"
                  ></path>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"
                  ></path>
                </svg>
              </button>
            </div>

            {#if showReportsMenu}
              <!-- divide-y divide-dark-100 dark:divide-dark-600 -->
              <div
                transition:fly|global={{ y: 20, duration: 200 }}
                class="z-10 origin-top-right absolute ltr:right-0 rtl:left-0 max-w-64 whitespace-nowrap rounded-md shadow-lg py-1 bg-white dark:bg-dark-700 border border-dark-200 dark:border-dark-600 focus:outline-hidden"
              >
                <a
                  use:link
                  href="/reports"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-primary-500 rounded-md" aria-hidden="true"></span>
                  {$_('Tax & Total')}
                </a>
                <a
                  use:link
                  href="/reports/sales"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-primary-500 rounded-md" aria-hidden="true"></span>
                  {$_('Sales Report')}
                </a>
                <a
                  use:link
                  href="/reports/purchases"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-yellow-500 rounded-md" aria-hidden="true"></span>
                  {$_('Purchases Report')}
                </a>
                <a
                  use:link
                  href="/reports/expenses"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-purple-500 rounded-md" aria-hidden="true"></span>
                  {$_('Expenses Report')}
                </a>
                <a
                  use:link
                  href="/reports/payments"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-green-500 rounded-md" aria-hidden="true"></span>
                  {$_('Payments Report')}
                </a>
                <a
                  use:link
                  href="/reports/keepings"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-pink-500 rounded-md" aria-hidden="true"></span>
                  {$_('Keepings Report')}
                </a>
                <a
                  use:link
                  href="/reports/customers"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-primary-500 rounded-md" aria-hidden="true"></span>
                  {$_('Customer Statement')}
                </a>
                <a
                  use:link
                  href="/reports/suppliers"
                  on:click={closeReportsMenu}
                  class="flex items-center px-4 py-2 gap-3 truncate text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
                >
                  <span class="w-2.5 h-2.5 -ltr:ml-1 rtl:mr-1 shrink-0 bg-error-500 rounded-md" aria-hidden="true"></span>
                  {$_('Supplier Statement')}
                </a>
              </div>
            {/if}
          </div>

          {#if $AppUser.admin}
            <a
              use:link
              href="/settings"
              use:shortcut={{ control: true, shift: true, code: 'Comma' }}
              class="{$_order_data?.showSearch
                ? 'hidden md:flex'
                : ''} p-1 rounded-md text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300"
            >
              <span class="sr-only">{$_('Open settings')}</span>
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                ></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
            </a>
          {/if}
        {/if}

        <!-- Profile dropdown -->
        <div class="relative" use:clickOutside on:click_outside={closeUserMenu}>
          <div class="flex items-center justify-center h-16">
            <button
              type="button"
              on:click={() => (showUserMenu = true)}
              class="max-w-xs h-8 px-0 lg:px-3 flex items-center text-sm text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300 rounded-md {showUserMenu
                ? 'bg-white dark:bg-dark-700'
                : ''}"
            >
              <span class="sr-only">{$_('Open user menu')}</span>
              <div class="block lg:hidden">
                <svg xmlns="http://www.w3.org/2000/svg" class="-mx-1 h-10 w-10" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z"
                    clip-rule="evenodd"
                  ></path>
                </svg>
              </div>
              <div class="hidden lg:flex md:item-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="ltr:-ml-2 rtl:-mr-2 ltr:mr-1 rtl:ml-1 h-6 w-6"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fill-rule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z"
                    clip-rule="evenodd"
                  ></path>
                </svg>
                <div class="flex items-center capitalize text-dark-900 dark:text-dark-100">
                  {$AppUser ? $AppUser.name : ''}
                </div>
              </div>
            </button>
          </div>

          {#if showUserMenu}
            <div
              transition:fly|global={{ y: 20, duration: 200 }}
              class="z-10 origin-top-right absolute ltr:right-0 rtl:left-0 w-48 rounded-md shadow-lg py-1 bg-white dark:bg-dark-700 border border-dark-200 dark:border-dark-600 focus:outline-hidden"
            >
              <!-- Active: "bg-dark-100", Not Active: "" -->
              <a
                use:link
                href="/profile"
                on:click={closeUserMenu}
                class="block px-4 py-2 text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
              >
                {$_('Your Profile')}
              </a>

              <a
                use:link
                href="/change_password"
                on:click={closeUserMenu}
                class="block px-4 py-2 text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
              >
                {$_('Change Password')}
              </a>

              <div class="my-1 border-b border-dark-200 dark:border-dark-600"></div>

              <a
                href="/#"
                on:click={signout}
                on:click={closeUserMenu}
                class="block px-4 py-2 text-sm text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-0"
              >
                {$_('Sign out')}
              </a>
            </div>
          {/if}
        </div>

        {#if $_order_data?.showSearch}
          <button
            type="button"
            on:click={() => toggleOrder()}
            use:shortcut={{ control: true, shift: true, code: 'KeyO' }}
            class="flex items-center lg:hidden ltr:ml-1 rtl:mr-1 px-3 py-2 text-sm font-bold rounded-md text-dark-500 hover:text-dark-600 dark:text-dark-400 dark:hover:text-dark-300"
          >
            <span class="sr-only">{$_('View order')}</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 my-px mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
            </svg>
            {$_order_data.orders.find(o => o.order_id == $_order_data.oId)?.order_ref || ''}
          </button>
        {/if}
      </div>
    </div>
  </div>
</nav>

{#if showModal}
  <Modal on:close={() => (showModal = false)} maxWidth="max-w-2xl">
    <div class="-m-6 bg-white dark:bg-dark-900 shadow-sm overflow-hidden sm:rounded-lg">
      <div class="px-4 py-4 sm:px-6">
        <h3 class="text-lg leading-6 font-medium">
          {$_('Application Alerts')}
        </h3>
        <!-- <p class="mt-1 max-w-2xl text-sm">{$_('Please note the shortcut keys below.')}</p> -->
      </div>
      <div class="border-t border-dark-200 dark:border-dark-700 px-4 pb-4">
        {#if loading}
          <Loading height="h-56 rounded-md mt-4" />
        {:else}
          <dl class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              on:click={() => goTo('/products?alerts=1')}
              class="block ltr:text-left rtl:text-right w-full mt-4 px-4 py-5 bg-dark-50 border dark:border-dark-700 dark:bg-dark-800 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg overflow-hidden sm:p-6"
            >
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400 truncate">
                {$_('Low Stock Items')}
              </dt>
              <dd class="mt-1 text-3xl font-semibold text-dark-900 dark:text-dark-100">
                {alerts.items}
              </dd>
            </button>
            <button
              on:click={() => goTo('/customers?overdue=1')}
              class="block ltr:text-left rtl:text-right w-full mt-4 px-4 py-5 bg-dark-50 border dark:border-dark-700 dark:bg-dark-800 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg overflow-hidden sm:p-6"
            >
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400 truncate">
                {$_('Customers reaching limit')}
              </dt>
              <dd class="mt-1 text-3xl font-semibold text-dark-900 dark:text-dark-100">
                {alerts.customers}
              </dd>
            </button>
          </dl>
          <dl class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              on:click={() => goTo('/sales?status=pending')}
              class="block ltr:text-left rtl:text-right px-4 py-5 bg-dark-50 border dark:border-dark-700 dark:bg-dark-800 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg overflow-hidden sm:p-6"
            >
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400 truncate">
                {$_('Pending Sales')}
              </dt>
              <dd class="mt-1 text-3xl font-semibold text-dark-900 dark:text-dark-100">
                {alerts.sales}
              </dd>
            </button>
            <button
              on:click={() => goTo('/purchases?status=pending')}
              class="block ltr:text-left rtl:text-right px-4 py-5 bg-dark-50 border dark:border-dark-700 dark:bg-dark-800 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg overflow-hidden sm:p-6"
            >
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400 truncate">
                {$_('Pending Purchases')}
              </dt>
              <dd class="mt-1 text-3xl font-semibold text-dark-900 dark:text-dark-100">
                {alerts.purchases}
              </dd>
            </button>
          </dl>
        {/if}
      </div>
    </div>
  </Modal>
{/if}

{#if showShorcuts}
  <Modal on:close={() => (showShorcuts = false)} maxWidth="max-w-md lg:max-w-3xl">
    <div class="-m-6 bg-white dark:bg-dark-900 shadow-sm overflow-hidden sm:rounded-lg">
      <div class="px-4 py-5 sm:px-6">
        <h3 class="text-lg leading-6 font-medium">
          {$_('Application Shortcuts')}
        </h3>
        <p class="mt-1 max-w-2xl text-sm">
          {$_('Please note the shortcut keys below.')}
        </p>
      </div>
      <div class="border-t border-dark-200 dark:border-dark-700">
        <dl class="grid grid-cols-1 lg:grid-cols-2 dark:bg-dark-800 divide-x dark:divide-dark-700">
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Dashboard')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              <code class="border dark:border-dark-600 text-xs rounded-md px-2 py-1 ltr:ml-1 rtl:mr-1">Control + Shift + D</code>
            </dd>
          </div>
          {#if $AppUser.admin}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium">{$_('Settings')}</dt>
              <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
                <code class="border dark:border-dark-600 text-xs rounded-md px-2 py-1 ltr:ml-1 rtl:mr-1">Control + Shift + ,</code>
              </dd>
            </div>
          {/if}
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('POS')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              <code class="border dark:border-dark-600 text-xs rounded-md px-2 py-1 ltr:ml-1 rtl:mr-1">Alt + P</code>
            </dd>
          </div>
          <!-- <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Misc')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>{$_('Alerts')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Shift + A</code></div>
                <div>{$_('Shortcuts')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Shift + K</code></div>
              </span>
            </dd>
          </div> -->
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Alerts')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div><code class="ltr:ml-1 rtl:mr-1">Control + Shift + A</code></div>
              </span>
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Sales')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + S</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + S</code>
                </div>
              </span>
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Customers')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + C</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + C</code>
                </div>
              </span>
            </dd>
          </div>
          {#if $AppUser.admin || $AppUser.manager}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium">{$_('Purchases')}</dt>
              <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
                <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                  <div>
                    {$_('Add')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Alt + P</code>
                  </div>
                  <div>
                    {$_('List')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Shift + P</code>
                  </div>
                </span>
              </dd>
            </div>
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium">{$_('Suppliers')}</dt>
              <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
                <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                  <div>
                    {$_('Add')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Alt + X</code>
                  </div>
                  <div>
                    {$_('List')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Shift + X</code>
                  </div>
                </span>
              </dd>
            </div>
          {/if}
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Payments')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + M</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + M</code>
                </div>
              </span>
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Expenses')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + E</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + E</code>
                </div>
              </span>
            </dd>
          </div>
          {#if $AppUser.admin || $AppUser.manager}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium">{$_('Keepings')}</dt>
              <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
                <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                  <div>
                    {$_('Add')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Alt + K</code>
                  </div>
                  <div>
                    {$_('List')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Shift + K</code>
                  </div>
                </span>
              </dd>
            </div>
          {/if}
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Products')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + I</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + I</code>
                </div>
              </span>
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Gift Cards')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + G</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + G</code>
                </div>
              </span>
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Categories')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + F</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + F</code>
                </div>
              </span>
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Units')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + M</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + M</code>
                </div>
              </span>
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium">{$_('Taxes')}</dt>
            <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
              <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                <div>
                  {$_('Add')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Control + Alt + T</code>
                </div>
                <div>
                  {$_('List')} &rarr;
                  <code class="ltr:ml-1 rtl:mr-1">Control + Shift + T</code>
                </div>
              </span>
            </dd>
          </div>
          {#if $AppUser.admin}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:items-center sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium">{$_('Users')}</dt>
              <dd class="mt-1 text-xs sm:mt-0 sm:col-span-2">
                <span class="inline-block border dark:border-dark-600 text-xs rounded-md px-2 py-1">
                  <div>
                    {$_('Add')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Alt + U</code>
                  </div>
                  <div>
                    {$_('List')} &rarr;
                    <code class="ltr:ml-1 rtl:mr-1">Control + Shift + U</code>
                  </div>
                </span>
              </dd>
            </div>
          {/if}
          <div class="py-1"></div>
        </dl>
        <div class="border-t border-dark-200 dark:border-dark-700 px-4 py-3 sm:grid sm:grid-cols-6 sm:items-center sm:gap-4 sm:px-6">
          <dt class="text-sm font-medium">{$_('Reports')}</dt>
          <dd class="mt-1 text-xs sm:mt-0 sm:col-span-5">
            <span class="grid sm:grid-cols-2 border dark:border-dark-600 text-xs rounded-md px-2 py-1">
              <div>
                {$_('Sales')} &rarr; <code class="ltr:ml-1 rtl:mr-1">Alt + Shift + S</code>
              </div>
              <div>
                {$_('Purchases')} &rarr;
                <code class="ltr:ml-1 rtl:mr-1">Alt + Shift + P</code>
              </div>
              <div>
                {$_('Expenses')} &rarr;
                <code class="ltr:ml-1 rtl:mr-1">Alt + Shift + E</code>
              </div>
              <div>
                {$_('Payments')} &rarr;
                <code class="ltr:ml-1 rtl:mr-1">Alt + Shift + M</code>
              </div>
              <div>
                {$_('Customer Statement')} &rarr;
                <code class="ltr:ml-1 rtl:mr-1">Alt + Shift + C</code>
              </div>
              <div>
                {$_('Supplier Statement')} &rarr;
                <code class="ltr:ml-1 rtl:mr-1">Alt + Shift + V</code>
              </div>
            </span>
          </dd>
        </div>
      </div>
    </div>
  </Modal>
{/if}

{#if showRegisterDetails && $_open_register}
  <CloseRegister register={$_open_register} on:closed={onRegisterDetailsClosed} on:close={() => (showRegisterDetails = false)} />
{/if}
