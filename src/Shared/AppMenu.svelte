<script>
// Tauri
import { invoke } from '@tauri-apps/api/core';
import { getVersion } from '@tauri-apps/api/app';
import { exit, relaunch } from '@tauri-apps/plugin-process';
import { check } from '@tauri-apps/plugin-updater';

import { _ } from '@app/i18n';
import { _db } from '@stores/Setup';
import { onMount } from 'svelte';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { scale } from 'svelte/transition';
import Confirm from '@shared/Confirm.svelte';
import { shortcut } from '@helpers/shortcut';
import { _state, _win } from '@stores/AppState';
import { push, location } from '@helpers/router';
import { notifications } from '@stores/Notifications';
import { clickOutside } from '@helpers/clickOutside.ts';
import { openLogs, openBackups, openNative, backupDatabase } from '@helpers/helpers';

let version = null;
let confirm = false;
let updateData = {};
let pendingUpdate = null;
let showMenu = false;
let showHidden = false;
let confirmUpdate = false;
let items = [
  {
    name: 'Dashboard',
    href: '/',
    key: 'Alt+I',
    shortcut: { alt: true, code: 'KeyD' },
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 ltr:mr-3 rtl:ml-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>',
  },
  {
    name: 'POS Sale',
    href: '/pos',
    key: 'Alt+P',
    shortcut: { alt: true, code: 'KeyP' },
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 ltr:mr-3 rtl:ml-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>',
  },
  {
    name: 'Settings',
    href: '/settings',
    key: 'Alt+S',
    shortcut: { alt: true, code: 'KeyS' },
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 ltr:mr-3 rtl:ml-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>',
  },
];

let actions = [
  {
    name: 'Backup',
    action: backup,
    icon: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="h-4 w-4 ltr:mr-3 rtl:ml-3"><path stroke-linecap="round" stroke-linejoin="round" d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0118 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3l1.5 1.5 3-3.75" /></svg>',
  },
  {
    name: 'Restore',
    action: restore,
    icon: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="h-4 w-4 ltr:mr-3 rtl:ml-3"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" /></svg>',
  },
];

onMount(async () => {
  version = await getVersion();
});

function goto(page) {
  showMenu = false;
  push(page);
}

function showAbout() {
  _state.update(s => ({ ...s, about: true }));
  showMenu = false;
}

// Backups hold every record (including password hashes), and restore/reset replace or delete all
// of them, so these actions are for admins only.
async function backup() {
  showMenu = false;
  if (!$AppUser?.admin) return;
  let { done, filePath } = await backupDatabase();
  if (done) {
    notifications.success($_('Success!'), $_('Backup has been saved.') + ' (' + filePath + ')');
  }
}

async function restore() {
  showMenu = false;
  if (!$AppUser?.admin) return;
  _state.update(s => ({ ...s, restore: true }));
}

async function openBackupsNow() {
  showMenu = false;
  if (!$AppUser?.admin) return;
  await openBackups();
}

async function openLogsNow() {
  showMenu = false;
  await openLogs();
}

async function checkUpdateNow() {
  showMenu = false;
  if (updateData.new) {
    confirmUpdate = true;
  } else if (updateData.current) {
    notifications.info('You are using the latest version.');
    return true;
  }
  const update = await check().catch(error => {
    notifications.error('Error!', error.toString());
    return undefined;
  });
  if (update) {
    pendingUpdate = update;
    updateData.current = update.currentVersion;
    updateData.new = { version: update.version, date: update.date, body: update.body };
    confirmUpdate = true;
  } else if (update === null) {
    notifications.info('You are using the latest version.');
  }
}

async function installUpdateNow() {
  confirmUpdate = false;
  notifications.info('Downloading the latest version & update will start once download completed.');
  const update = pendingUpdate ?? (await check());
  if (update) {
    await update.downloadAndInstall();
    await relaunch();
  }
}

async function close() {
  await backupDatabase(true, 'close');
  await invoke('close_app');
}

async function resetData() {
  if (!$AppUser?.admin) return;
  // Keep a copy in the Backups folder, like Settings > Delete database does.
  await backupDatabase(false, '', null, true);
  await _db.destroy();
  localStorage.removeItem('logged_user');
  sessionStorage.removeItem('logged_user');
  AppUser.update(() => null);
  setTimeout(() => push('/login'), 100);
  setTimeout(() => window.location.reload(), 150);
}

async function keyDownEvent(e) {
  // if (e.key == 'Alt' || e.keyCode == 'keyCode') {
  if (e.altKey && e.shiftKey) {
    showHidden = true;
  }
}

async function keyUpEvent(e) {
  // if (e.key == 'Alt' || e.keyCode == 'keyCode') {
  if (e.altKey || e.shiftKey) {
    showHidden = false;
  }
}
</script>

<svelte:window on:keydown={keyDownEvent} on:keyup={keyUpEvent} />

<div
  class="fixed {$_win.is_mac ? 'right-0' : 'left-0'} inline-block ltr:text-left rtl:text-right"
  use:clickOutside
  on:click_outside={() => (showMenu = false)}
>
  <div class="relative z-10">
    <button
      type="button"
      on:click={() => (showMenu = !showMenu)}
      use:shortcut={{ alt: true, code: 'KeyM' }}
      class="flex h-8 items-center px-2 text-black select-none focus:ring-0 focus:outline-hidden"
    >
      <span class="sr-only">{$_('App Menu')}</span>
      <img src="/icon.png" alt="POS" class="h-5 max-w-8 select-none focus:outline-hidden" />
    </button>
  </div>
  {#if showMenu}
    <!-- transition:fly|global={{ y: 20, duration: 200 }} -->
    <div
      role="presentation"
      class="bg-dark-500/0 fixed top-8 right-0 bottom-0 left-0 z-40 w-full transition-opacity"
      on:click={() => (showMenu = false)}
    ></div>
    <div
      transition:scale|global={{ duration: 200, delay: 0, opacity: 0, start: 0 }}
      class="dark:bg-dark-900 absolute top-full z-50 mb-4 w-56 bg-white focus:outline-hidden {$_win.is_mac
        ? 'right-0 origin-top-right rounded-bl-lg'
        : 'left-0 origin-top-left rounded-br-lg'}"
    >
      <div
        class="dark:border-dark-700 overflow-hidden {$_win.is_mac
          ? 'right-0 left-auto origin-top-right rounded-bl-lg border-b border-l'
          : 'right-auto left-0 origin-top-left rounded-br-lg border-r border-b'}"
      >
        {#if $AppUser?.id}
          {#each items as item}
            <button
              type="button"
              use:shortcut={item.shortcut}
              on:click={() => goto(item.href)}
              class="flex w-full items-center justify-between px-4 py-1.5 text-left text-sm {$location == item.href
                ? 'text-dark-700 dark:text-dark-300 bg-dark-100 dark:bg-dark-800 hover:bg-dark-100 dark:hover:bg-dark-800'
                : 'text-dark-900 dark:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-800 hover:text-black'}"
            >
              <span class="flex items-center justify-start">
                {@html item.icon}
                {$_(item.name)}
              </span>
              <span class="font-mono text-[11px]">{item.key}</span>
            </button>
          {/each}
          <div class="dark:border-dark-700 border-t"></div>
        {/if}
        {#if $AppUser?.admin}
          {#each actions as act}
            <button
              type="button"
              on:click={() => act.action()}
              class="text-dark-900 dark:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-800 flex w-full items-center justify-between px-4 py-1.5 text-left text-sm hover:text-black"
            >
              <span class="flex items-center justify-start">
                {@html act.icon}
                {$_(act.name)}
              </span>
            </button>
          {/each}
          <div class="dark:border-dark-700 border-t"></div>
        {/if}
        {#if $AppUser?.admin && showHidden}
          <Confirm confirmText="Yes, delete" cancelText="No" let:confirm={confirmThis}>
            <button
              type="button"
              on:click={() => confirmThis(resetData)}
              class="text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 flex w-full items-center justify-between px-4 py-1.5 text-left text-sm hover:text-black"
            >
              <span class="text-error-500 flex items-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="1.5"
                  stroke="currentColor"
                  class="h-4 w-4 ltr:mr-3 rtl:ml-3"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z"
                  ></path>
                </svg>
                {$_('Reset Data')}
              </span>
            </button>
            <span slot="title">{$_('Delete all the data?')}</span>
            <span slot="description">{$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the data?')}</span>
          </Confirm>
        {/if}
        <button
          type="button"
          on:click={() => openLogsNow()}
          use:shortcut={{ alt: true, code: 'KeyL' }}
          class="text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 flex w-full items-center justify-between px-4 py-1.5 text-left text-sm hover:text-black"
        >
          <span class="flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-4 w-4 ltr:mr-3 rtl:ml-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z"
              ></path>
            </svg>
            {$_('Open Logs')}
          </span>
          <span class="font-mono text-[11px]">Alt+L</span>
        </button>
        {#if $AppUser?.admin}
          <button
            type="button"
            on:click={() => openBackupsNow()}
            use:shortcut={{ alt: true, code: 'KeyL' }}
            class="text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 flex w-full items-center justify-between px-4 py-1.5 text-left text-sm hover:text-black"
          >
            <span class="flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4 ltr:mr-3 rtl:ml-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z"
                ></path>
              </svg>
              {$_('Open Backups')}
            </span>
          </button>
        {/if}
        <button
          type="button"
          on:click={() => checkUpdateNow()}
          class="text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 flex w-full items-center px-4 py-1.5 text-left text-sm hover:text-black"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="2"
            stroke="currentColor"
            class="h-4 w-4 ltr:mr-3 rtl:ml-3"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 9.75v6.75m0 0l-3-3m3 3l3-3m-8.25 6a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
            ></path>
          </svg>
          {$_('Check for update')}
        </button>
        <button
          type="button"
          on:click={showAbout}
          class="text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 flex w-full items-center px-4 py-1.5 text-left text-sm hover:text-black"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-4 w-4 ltr:mr-3 rtl:ml-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          {$_('About') + ' ' + window.app_title}
        </button>
        <div class="dark:border-dark-700 border-t"></div>
        <button
          type="button"
          on:click={() => close()}
          use:shortcut={{ alt: true, code: 'F4' }}
          class="text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 flex w-full items-center justify-between px-4 py-1.5 text-left text-sm hover:text-black"
        >
          <span class="flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-4 w-4 ltr:mr-3 rtl:ml-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              ></path>
            </svg>
            {$_('Quit')}
          </span>
          <span class="font-mono text-[11px]">Alt+F4</span>
        </button>
      </div>
    </div>
  {/if}
</div>

{#if confirmUpdate}
  <Modal on:close={() => (confirmUpdate = false)} maxWidth="max-w-xs" closeable={true} backdrop={true}>
    <div class="-mt-2 mb-4">
      <h4 class="mb-2 text-lg font-bold">{$_('Update available')}</h4>
      <p class="mb-2 text-sm">
        {$_('You are using older version')} <code class="text-xs font-bold text-black dark:text-white">{updateData.current}</code>, {$_(
          'a new version'
        )}
        <code class="text-xs font-bold text-black dark:text-white">{updateData.new.version}</code>
        {$_('is available.')}
      </p>
      <p class="mb-2 text-sm">{$_('Do you want to install update now?')}</p>
    </div>
    <div slot="footer" class="flex flex-row-reverse">
      <button
        type="button"
        on:click={() => installUpdateNow()}
        class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-300 inline-flex w-auto justify-center rounded-md border border-transparent px-4 py-2 text-sm font-bold text-white shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden ltr:ml-3 rtl:ml-3 rtl:ltr:mr-3 print:shadow-none"
      >
        {$_('Yes, install now')}
      </button>
      <button
        type="button"
        on:click={() => (confirmUpdate = false)}
        class="border-dark-300 text-dark-700 dark:text-dark-300 hover:text-dark-500 focus:ring-primary-300 mt-0 inline-flex w-auto justify-center rounded-md border bg-white px-4 py-2 text-sm font-bold shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:shadow-none print:dark:bg-white"
      >
        {$_('No')}
      </button>
    </div>
  </Modal>
{/if}
