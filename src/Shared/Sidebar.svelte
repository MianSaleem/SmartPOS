<script lang="ts">
import { link } from 'svelte-spa-router';
import active from 'svelte-spa-router/active';

import { _ } from '@app/i18n';
import { AppUser } from '@stores/AppUser';
import { shortcut } from '@helpers/shortcut';
import { _order_data } from '@stores/OrderData';

let hideFromStaff = [
  '/purchases/add',
  '/products/add',
  '/suppliers?add=yes',
  '/categories?add=yes',
  '/units?add=yes',
  '/taxes?add=yes',
  '/keepings/add',
];
let createMenus = [
  { label: $_('Add Sale'), link: '/sales/add', shortcut: { control: true, alt: true, code: 'KeyS' } },
  { label: $_('Add Purchase'), link: '/purchases/add', shortcut: { control: true, alt: true, code: 'KeyP' } },
  { label: $_('Add Payment'), link: '/payments?add=yes', shortcut: { control: true, alt: true, code: 'KeyM' } },
  { label: $_('Add Expense'), link: '/expenses?add=yes', shortcut: { control: true, alt: true, code: 'KeyE' } },
  { label: $_('Add House Keeping'), link: '/keepings/add', shortcut: { control: true, alt: true, code: 'KeyK' } },
  { label: $_('Add Product'), link: '/products/add', shortcut: { control: true, alt: true, code: 'KeyI' } },
  { label: $_('Add Customer'), link: '/customers?add=yes', shortcut: { control: true, alt: true, code: 'KeyC' } },
  { label: $_('Add Supplier'), link: '/suppliers?add=yes', shortcut: { control: true, alt: true, code: 'KeyX' } },
  { label: $_('Add Category'), link: '/categories?add=yes', shortcut: { control: true, alt: true, code: 'KeyF' } },
  { label: $_('Add Unit'), link: '/units?add=yes', shortcut: { control: true, alt: true, code: 'KeyD' } },
  { label: $_('Add Tax'), link: '/taxes?add=yes', shortcut: { control: true, alt: true, code: 'KeyT' } },
];

let adminCreateMenus = [];
if ($AppUser.admin) {
  adminCreateMenus = [{ label: $_('Add User'), link: '/users?add=yes', shortcut: { control: true, alt: true, code: 'KeyU' } }];
}

let reportMenus = [
  { label: $_('General Report'), link: '/reports', shortcut: { alt: true, shift: true, code: 'KeyG' }, color: 'bg-neutal-500' },
  { label: $_('Sales Report'), link: '/reports/sales', shortcut: { alt: true, shift: true, code: 'KeyS' }, color: 'bg-primary-500' },
  { label: $_('Purchases Report'), link: '/reports/purchases', shortcut: { alt: true, shift: true, code: 'KeyP' }, color: 'bg-yellow-500' },
  { label: $_('Expenses Report'), link: '/reports/expenses', shortcut: { alt: true, shift: true, code: 'KeyE' }, color: 'bg-purple-500' },
  { label: $_('Payments Report'), link: '/reports/payments', shortcut: { alt: true, shift: true, code: 'KeyM' }, color: 'bg-green-500' },
  { label: $_('Keepings Report'), link: '/reports/keepings', shortcut: { alt: true, shift: true, code: 'KeyK' }, color: 'bg-green-500' },
  {
    label: $_('Customer Statement'),
    link: '/reports/customers',
    shortcut: { alt: true, shift: true, code: 'KeyC' },
    color: 'bg-primary-500',
  },
  {
    label: $_('Supplier Statement'),
    link: '/reports/suppliers',
    shortcut: { alt: true, shift: true, code: 'KeyV' },
    color: 'bg-error-500',
  },
];
</script>

<div class="z-0 flex shrink-0 print:hidden print:dark:hidden">
  <div
    class="sidebar flex flex-col {$_order_data?.miniSidebar
      ? 'w-16 mini'
      : 'w-16 xl:w-56'} ltr:border-r rtl:border-l border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800"
  >
    <div class="bg-white dark:bg-dark-800 shrink-0 border-b border-dark-200 dark:border-dark-700">
      <div class="flex justify-start items-center h-16 px-1">
        <!-- {#if $_app_settings.logo}
          <div class="max-h-12 w-36 mx-auto rounded-md overflow-hidden">
            <img src="{URL.createObjectURL($_app_settings.logo)}" alt="{$_app_settings?.company}" class="max-h-full max-w-full" />
          </div>
        {:else} -->
        <div class="{$_order_data?.miniSidebar ? 'flex' : 'flex xl:hidden'} w-full items-center justify-center">
          <img src="/icon-dark.png" alt={window.app_title} class="block dark:hidden h-10 w-10 select-none" draggable="false" />
          <img src="/icon.png" alt={window.app_title} class="hidden dark:block h-10 w-10 select-none" draggable="false" />
        </div>
        <div class="{$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:flex'} w-full items-center px-1">
          <img
            src={window.app_logo.light}
            alt={window.app_title}
            class="block dark:hidden h-auto w-full max-w-48 select-none"
            draggable="false"
          />
          <img
            src={window.app_logo.dark}
            alt={window.app_title}
            class="hidden dark:block h-auto w-full max-w-48 select-none"
            draggable="false"
          />
        </div>
        <!-- {/if} -->
      </div>
    </div>

    <div class="-mb-3 flex-1 flex flex-col overflow-y-auto">
      <!-- <div use:clickOutside on:click_outside="{closeUserMenu}" class="px-3 mt-6 relative inline-block text-left">
        <div>
          <button
            type="button"
            on:click="{() => (showUserMenu = !showUserMenu)}"
            class="group w-full bg-dark-100 dark:bg-dark-900 rounded-md px-3.5 py-2 text-sm text-left font-medium text-dark-700 dark:text-dark-300 hover:bg-dark-200"
            id="options-menu-button"
            aria-expanded="false"
            aria-haspopup="true">
            <span class="flex w-full justify-between items-center">
              <span class="flex min-w-0 items-center justify-between space-x-3">
                <img
                  class="w-10 h-10 bg-dark-300 dark:bg-dark-700 rounded-full shrink-0"
                  src="https://images.unsplash.com/photo-1502685104226-ee32379fefbe?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=3&w=256&h=256&q=80"
                  alt="" />
                <span class="flex-1 flex flex-col min-w-0">
                  <span class="text-dark-900 dark:text-dark-100 text-sm font-medium truncate">Jessy Schwarz</span>
                  <span class="text-dark-500 dark:text-dark-400 text-sm truncate">@jessyschwarz</span>
                </span>
              </span>
              <svg
                class="shrink-0 h-5 w-5 text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true">
                <path
                  fill-rule="evenodd"
                  d="M10 3a1 1 0 01.707.293l3 3a1 1 0 01-1.414 1.414L10 5.414 7.707 7.707a1 1 0 01-1.414-1.414l3-3A1 1 0 0110 3zm-3.707 9.293a1 1 0 011.414 0L10 14.586l2.293-2.293a1 1 0 011.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                  clip-rule="evenodd">
                  </path>
              </svg>
            </span>
          </button>
        </div>

        {#if showUserMenu}
          <div
            transition:fly|global="{{ y: 25, duration: 200 }}"
            class="z-10 mx-3 origin-top absolute right-0 left-0 mt-1 rounded-md shadow-lg bg-white dark:bg-dark-700 divide-y divide-dark-200 dark:divide-dark-600 focus:outline-hidden"
            role="menu"
            aria-orientation="vertical"
            aria-labelledby="options-menu-button"
            tabindex="-1">
            <div class="py-1" role="none">
              <a
                href="/#"
                class="text-dark-700 dark:text-dark-300 block px-4 py-2 text-sm"
                role="menuitem"
                tabindex="-1"
                id="options-menu-item-0">View profile</a>
              <a
                href="/#"
                class="text-dark-700 dark:text-dark-300 block px-4 py-2 text-sm"
                role="menuitem"
                tabindex="-1"
                id="options-menu-item-1">Settings</a>
              <a
                href="/#"
                class="text-dark-700 dark:text-dark-300 block px-4 py-2 text-sm"
                role="menuitem"
                tabindex="-1"
                id="options-menu-item-2">Notifications</a>
            </div>
            <div class="py-1" role="none">
              <a
                href="/#"
                class="text-dark-700 dark:text-dark-300 block px-4 py-2 text-sm"
                role="menuitem"
                tabindex="-1"
                id="options-menu-item-3">Get desktop app</a>
              <a
                href="/#"
                class="text-dark-700 dark:text-dark-300 block px-4 py-2 text-sm"
                role="menuitem"
                tabindex="-1"
                id="options-menu-item-4">Support</a>
            </div>
            <div class="py-1" role="none">
              <a
                href="/#"
                class="text-dark-700 dark:text-dark-300 block px-4 py-2 text-sm"
                role="menuitem"
                tabindex="-1"
                id="options-menu-item-5">Logout</a>
            </div>
          </div>
        {/if}
      </div> -->
      <!-- Sidebar Search -->
      <!-- <div class="px-3 mt-5">
        <label for="search" class="sr-only">Search</label>
        <div class="mt-1 relative rounded-md shadow-xs">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none" aria-hidden="true">
            <svg
              class="mr-3 h-4 w-4 text-dark-400"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true">
              <path
                fill-rule="evenodd"
                d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                clip-rule="evenodd">
                </path>
            </svg>
          </div>
          <input type="text" name="search" id="search" class="input pl-9" placeholder="Search" />
        </div>
      </div> -->

      <!-- Navigation -->
      <nav class="px-2 mt-4">
        <div class="space-y-1 flex flex-col justify-center">
          <!-- Current: "bg-dark-200 text-dark-900 dark:bg-dark-900 dark:text-dark-100", Default: "text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700" -->
          <a
            href="/"
            use:link
            use:active={{
              path: '/',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            use:shortcut={{ control: true, shift: true, code: 'KeyH' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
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
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              ></path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Home')}</span>
          </a>

          <a
            use:link
            use:active={{
              path: '/sales',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/sales"
            use:shortcut={{ control: true, shift: true, code: 'KeyS' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"> </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Sales')}</span>
          </a>

          <a
            use:link
            use:active={{
              path: '/registers',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/registers"
            use:shortcut={{ control: true, shift: true, code: 'KeyR' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 size-7"
              viewBox="0 0 20 20"
            >
              <path
                fill="currentColor"
                d="M7.16 3a2 2 0 0 0-1.736 1.008l-1.16 2.03A2 2 0 0 0 4 7.032V9a1 1 0 0 0 1 1h.071l-.716 2.007A1.5 1.5 0 0 0 3 13.5v2A1.5 1.5 0 0 0 4.5 17h11a1.5 1.5 0 0 0 1.5-1.5v-2a1.5 1.5 0 0 0-1.355-1.493L14.93 10H15a1 1 0 0 0 1-1V7.031a2 2 0 0 0-.264-.992l-1.16-2.031A2 2 0 0 0 12.839 3zm7.412 6l-.715-2H15v2zm-1.777-2l1.786 5H5.419l1.786-5zM6.143 7l-.714 2H5V7zM8.5 14h3a.5.5 0 0 1 0 1h-3a.5.5 0 0 1 0-1"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Register')}</span>
          </a>

          <a
            use:link
            use:active={{
              path: '/customers',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/customers"
            use:shortcut={{ control: true, shift: true, code: 'KeyC' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Customers')}</span>
          </a>

          {#if $AppUser.admin || $AppUser.manager}
            <a
              use:link
              use:active={{
                path: '/purchases',
                className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
                inactiveClassName:
                  'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
              }}
              href="/purchases"
              use:shortcut={{ control: true, shift: true, code: 'KeyP' }}
              class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
            >
              <svg
                class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                  ? 'mx-auto'
                  : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                >
                </path>
              </svg>
              <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Purchases')}</span>
            </a>

            <a
              use:link
              use:active={{
                path: '/suppliers',
                className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
                inactiveClassName:
                  'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
              }}
              href="/suppliers"
              use:shortcut={{ control: true, shift: true, code: 'KeyX' }}
              class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
            >
              <svg
                class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                  ? 'mx-auto'
                  : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                >
                </path>
              </svg>
              <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Suppliers')}</span>
            </a>
          {/if}

          <a
            use:link
            use:active={{
              path: '/payments',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/payments"
            use:shortcut={{ control: true, shift: true, code: 'KeyP' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Payments')}</span>
          </a>

          <a
            use:link
            use:active={{
              path: '/expenses',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/expenses"
            use:shortcut={{ control: true, shift: true, code: 'KeyE' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Expenses')}</span>
          </a>

          {#if $AppUser.admin || $AppUser.manager}
            <a
              use:link
              use:active={{
                path: '/keepings',
                className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
                inactiveClassName:
                  'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
              }}
              href="/keepings"
              use:shortcut={{ control: true, shift: true, code: 'KeyK' }}
              class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
            >
              <svg
                class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                  ? 'mx-auto'
                  : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fill-rule="evenodd"
                  d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z"
                  clip-rule="evenodd"
                >
                </path>
              </svg>
              <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('House Keeping')}</span>
            </a>
          {/if}

          <a
            use:link
            use:active={{
              path: '/products',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/products"
            use:shortcut={{ control: true, shift: true, code: 'KeyI' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fill-rule="evenodd"
                d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm2 2V5h1v1H5zM3 13a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm2 2v-1h1v1H5zM13 3a1 1 0 00-1 1v3a1 1 0 001 1h3a1 1 0 001-1V4a1 1 0 00-1-1h-3zm1 2v1h1V5h-1z"
                clip-rule="evenodd"
              >
              </path>
              <path
                d="M11 4a1 1 0 10-2 0v1a1 1 0 002 0V4zM10 7a1 1 0 011 1v1h2a1 1 0 110 2h-3a1 1 0 01-1-1V8a1 1 0 011-1zM16 9a1 1 0 100 2 1 1 0 000-2zM9 13a1 1 0 011-1h1a1 1 0 110 2v2a1 1 0 11-2 0v-3zM7 11a1 1 0 100-2H4a1 1 0 100 2h3zM17 13a1 1 0 01-1 1h-2a1 1 0 110-2h2a1 1 0 011 1zM16 17a1 1 0 100-2h-3a1 1 0 100 2h3z"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Products')}</span>
          </a>

          <a
            use:link
            use:active={{
              path: '/gift_cards',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/gift_cards"
            use:shortcut={{ control: true, shift: true, code: 'KeyG' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Gift Cards')}</span>
          </a>

          <a
            use:link
            use:active={{
              path: '/categories',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/categories"
            use:shortcut={{ control: true, shift: true, code: 'KeyF' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Categories')}</span>
          </a>

          <a
            use:link
            use:active={{
              path: '/units',
              className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
              inactiveClassName:
                'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
            }}
            href="/units"
            use:shortcut={{ control: true, shift: true, code: 'KeyM' }}
            class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
          >
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                ? 'mx-auto'
                : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fill-rule="evenodd"
                d="M4.649 3.084A1 1 0 015.163 4.4 13.95 13.95 0 004 10c0 1.993.416 3.886 1.164 5.6a1 1 0 01-1.832.8A15.95 15.95 0 012 10c0-2.274.475-4.44 1.332-6.4a1 1 0 011.317-.516zM12.96 7a3 3 0 00-2.342 1.126l-.328.41-.111-.279A2 2 0 008.323 7H8a1 1 0 000 2h.323l.532 1.33-1.035 1.295a1 1 0 01-.781.375H7a1 1 0 100 2h.039a3 3 0 002.342-1.126l.328-.41.111.279A2 2 0 0011.677 14H12a1 1 0 100-2h-.323l-.532-1.33 1.035-1.295A1 1 0 0112.961 9H13a1 1 0 100-2h-.039zm1.874-2.6a1 1 0 011.833-.8A15.95 15.95 0 0118 10c0 2.274-.475 4.44-1.332 6.4a1 1 0 11-1.832-.8A13.949 13.949 0 0016 10c0-1.993-.416-3.886-1.165-5.6z"
                clip-rule="evenodd"
              >
              </path>
            </svg>
            <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Units')}</span>
          </a>

          {#if $AppUser.admin || $AppUser.manager}
            <a
              use:link
              use:active={{
                path: '/taxes',
                className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
                inactiveClassName:
                  'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
              }}
              href="/taxes"
              use:shortcut={{ control: true, shift: true, code: 'KeyT' }}
              class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
            >
              <svg
                class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                  ? 'mx-auto'
                  : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z"
                >
                </path>
              </svg>
              <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Taxes')}</span>
            </a>
          {/if}
          {#if $AppUser.admin}
            <a
              use:link
              use:active={{
                path: '/users',
                className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
                inactiveClassName:
                  'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
              }}
              href="/users"
              use:shortcut={{ control: true, shift: true, code: 'KeyU' }}
              class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                  ? 'mx-auto'
                  : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                >
                </path>
              </svg>
              <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Users')}</span>
            </a>
            <a
              use:link
              use:active={{
                path: '/printers',
                className: 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100',
                inactiveClassName:
                  'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700',
              }}
              href="/printers"
              use:shortcut={{ control: true, shift: true, code: 'KeyU' }}
              class="group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar
                  ? 'mx-auto'
                  : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                >
                </path>
              </svg>

              <span class={$_order_data?.miniSidebar ? 'hidden' : 'hidden xl:block'}>{$_('Printers')}</span>
            </a>
          {/if}

          <!-- <a
            href="/#"
            class="text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700 group flex items-center justify-center xl:justify-start px-2 py-2 text-sm font-medium rounded-md">
            <svg
              class="text-dark-500 dark:text-dark-400 group-hover:text-dark-600 dark:group-hover:text-dark-200 {$_order_data?.miniSidebar ? 'mx-auto' : 'ltr:xl:mr-3 rtl:xl:ml-3'} shrink-0 h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z">
              </path>
            </svg>
            <span class="{$_order_data?.miniSidebar ? 'hidden' :'hidden lg:block'}">Recent</span>
          </a> -->
          <div class="-mt-2 -mb-1 py-0 h-px">
            {#each createMenus as menu}
              <a use:link href={menu.link} use:shortcut={menu.shortcut} class="cursor-default inline-block w-0 h-px">
                <span class="hidden">{menu.label}</span>
              </a>
            {/each}
            {#each adminCreateMenus as menu}
              <a use:link href={menu.link} use:shortcut={menu.shortcut} class="cursor-default inline-block w-0 h-px">
                <span class="hidden">{menu.label}</span>
              </a>
            {/each}
            {#each reportMenus as menu}
              <a use:link href={menu.link} use:shortcut={menu.shortcut} class="cursor-default inline-block w-0 h-px">
                <span class="hidden">{menu.label}</span>
              </a>
            {/each}
          </div>
        </div>
        <!-- <div class="{$_order_data?.miniSidebar ? 'hidden' : 'mt-4 hidden lg:block'} ">
          <h3 class="hidden lg:block px-3 text-xs font-semibold text-dark-500 uppercase tracking-wider" id="desktop-teams-headline">
            {$_('Reports')}
          </h3>
          <div class="mt-1 space-y-1" role="group" aria-labelledby="desktop-teams-headline">
            {#each reportMenus as menu}
              <a
                use:link
                href="{menu.link}"
                class="group flex items-center px-3 py-2 text-sm font-medium text-dark-700 dark:text-dark-300 rounded-md hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700">
                <span class="w-2.5 h-2.5 mr-4 {menu.color} rounded-full" aria-hidden="true">
                </span>
                <span class="truncate"> {menu.label} </span>
              </a>
            {/each}
          </div>
        </div> -->
      </nav>
    </div>
  </div>
</div>
