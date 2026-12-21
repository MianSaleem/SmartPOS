<script lang="ts">
// Tauri
import { platform } from '@tauri-apps/plugin-os';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getVersion } from '@tauri-apps/api/app';
import { relaunch } from '@tauri-apps/plugin-process';
import { getCurrentWebviewWindow, WebviewWindow } from '@tauri-apps/api/webviewWindow';
import { info, error, attachConsole } from '@tauri-apps/plugin-log';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';

import { parse } from 'qs';
import Cookies from 'js-cookie';
import { expoOut } from 'svelte/easing';
import { fade, fly } from 'svelte/transition';
import { onMount, onDestroy, tick, createEventDispatcher } from 'svelte';
import Router from 'svelte-spa-router';
import { location, querystring, push, link, replace, pop } from '@helpers/router';

import { _ } from '@app/i18n';
import routes from '@app/Routes';
import { _user } from '@stores/User';
import Modal from '@shared/Modal.svelte';
import Toast from '@shared/Toast.svelte';
import { AppUser } from '@stores/AppUser';
import { _printer } from '@stores/Printer';
import Topbar from '@shared/Topbar.svelte';
import AppMenu from '@shared/AppMenu.svelte';
import Loading from '@shared/Loading.svelte';
import Sidebar from '@shared/Sidebar.svelte';
import { reloadDB, _db, isCustomerView } from '@stores/Setup';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import CustomerView from '@views/POS/CustomerView.svelte';
import { _page, _state, _app_printers, _win } from '@stores/AppState';
import { openLogs, openNative, backupDatabase } from '@helpers/helpers';
import { _settings, _app_settings, _sync_status } from '@stores/AppData';
import { APP_WEBSITE, APP_DOCS, APP_LICENSE_URL } from '@app/config';
// getCurrentWebviewWindow() throws outside Tauri (e.g. `pnpm dev` in a browser)
const appWindow = isTauri() ? getCurrentWebviewWindow() : null;

// @ts-ignore
try {
  // @ts-ignore
  _state.update(() => ({
    db_mode: import.meta.env.APP_DATABASE_MODE || 'local',
    remote_db_url: import.meta.env.APP_DATABASE_URL || '',
    db_sync: import.meta.env.APP_DATABASE_SYNC == '1' ? true : false,
  }));
} catch {
  // @ts-ignore
  _state.update(() => ({
    db_sync: false,
    db_mode: 'local',
    remote_db_url: '',
  }));
}

let hash = '';
let detach: any;
let show = false;
let saving = false;
let status: string;
let version = null;
let updateData = {};
let pendingUpdate: Update | null = null;
let loggedUser: any;
let dheight = '65px';
let form_errors = {};
let oheight = '206px';
let detecting = false;
let isLoggedIn = false;
let previousPage = null;
let restore_file = null;
let platformName = null;
let confirmUpdate = false;
let restore_filename = null;

$: {
  isLoggedIn = !!loggedUser;
  // if (!window.location.href.includes('add')) {
  _page.update(p => ({ ...p, previous: $_page.current || $location, current: $location }));
  // }
  if ($querystring) {
    let parsed = parse($querystring);
    // console.log(parsed);

    if (parsed.view && $location == '/') {
      // push('/' + parsed.view);
      setTimeout(() => push('/' + parsed.view), 0);
      // setTimeout(() => console.log(window.location.href), 5000);
    }
  }
}
// $: { document.dir = $dir; }
const dispatch = createEventDispatcher();
const userSub = AppUser.subscribe(u => {
  loggedUser = u;
  if (!u) {
    localStorage.setItem('previous_page', $location);
    setTimeout(() => push('/login'), 0);
  }
});

onDestroy(async () => {
  userSub();
  if (isTauri()) {
    detach();
  }
});

onMount(async () => {
  window.app_title = 'SmartPOS';
  // Keyed by UI theme: dark-text logo on light theme, light-text logo on dark theme
  window.app_logo = { light: '/smartpos-logo-dark.png', dark: '/smartpos-logo-light.png' };
  document.getElementById('app-loading').style.display = 'none';
  // let isMac = navigator.platform.indexOf('Mac') === 0;
  // _win.update(w => ({ ...w, is_mac: isMac }));
  if ($_app_settings?.rtl) {
    document.documentElement.dir = 'rtl';
  }
  // Tauri
  if (isTauri()) {
    detach = await attachConsole();
    platformName = await platform();
    // let isMac = false;
    let isMac = platformName == 'macos';
    const is_fullscreen = await appWindow.isFullscreen();
    _win.update(w => ({ ...w, is_tauri: true, is_mac: isMac, is_fullscreen }));
    await appWindow.onFocusChanged(({ payload: focused }) => {
      _win.update(w => ({ ...w, is_focused: focused }));
    });
    await appWindow.onResized(async () => {
      const is_fullscreen = await appWindow.isFullscreen();
      _win.update(w => ({ ...w, is_fullscreen }));
    });
  }
  // Let the first title-bar height apply instantly, then animate later changes (macOS full screen).
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('titlebar-animated')));
  // setTimeout(() => console.log(window.location.href), 5000);

  if (isTauri() && !$location.includes('/customer_view')) {
    // Tauri
    version = await getVersion();

    await invoke('get_env_vars')
      .then((res: string) => {
        let env = JSON.parse(res);
        if (env.APP_DATABASE_MODE) {
          // @ts-ignore
          _state.update(() => ({
            db_mode: env.APP_DATABASE_MODE || 'local',
            remote_db_url: env.APP_DATABASE_URL || null,
            db_sync: env.APP_DATABASE_URL && env.APP_DATABASE_SYNC == 1 ? true : false,
          }));
        }
      })
      .catch(err => error(err));
  }

  if (!isCustomerView) {
    // @ts-ignore
    if ($_state.db_mode == 'local' && $_state.db_sync && $_state.remote_db_url) {
      // Enable remote sync
      const opts = { live: true, retry: true };
      // @ts-ignore
      const remoteCouch = $_state.remote_db_url;
      // _db.replicate
      //   .from(remoteCouch)
      //   .on('complete', res => {
      //     if (res.ok) {
      //       show = true;
      //       status = 'complete';
      //       _sync_status.update(() => status);
      //       setTimeout(() => (show = false), 2000);
      //     }

      _db
        .sync(remoteCouch, opts)
        .on('active', () => {
          show = true;
          status = 'active';
          _sync_status.update(() => status);
          setTimeout(() => (show = false), 2000);
        })
        .on('change', () => {
          show = true;
          status = 'change';
          _sync_status.update(() => status);
          setTimeout(() => (show = false), 2000);
        })
        .on('complete', () => {
          show = true;
          status = 'complete';
          _sync_status.update(() => status);
          setTimeout(() => (show = false), 2000);
        })
        .on('paused', err => {
          show = true;
          status = 'paused';
          _sync_status.update(() => status);
          setTimeout(() => (show = false), 2000);
          if (err) {
            console.error('on-paused', err);
            notifications.error(
              $_('Remote database error'),
              $_(err.message) || $_(err.doc.message) || $_(err.doc.reason) || err.toString()
            );
          }
        })
        .on('denied', err => {
          show = true;
          status = 'denied';
          console.error('on-denied', err);
          _sync_status.update(() => status);
          setTimeout(() => (show = false), 2000);
          if (err && err.doc.error != 'forbidden') {
            notifications.error(
              $_('Remote database error'),
              $_(err.message) || $_(err.doc.message) || $_(err.doc.reason) || err.toString()
            );
          }
        })
        .on('error', err => {
          show = true;
          status = 'error';
          setTimeout(() => (show = false), 2000);
          if (err) {
            console.error('on-error', err);
            _sync_status.update(() => status);
            notifications.error(
              $_('Remote database error'),
              $_(err.message) || $_(err.doc.message) || $_(err.doc.reason) || err.toString()
            );
          }
        });
      // })
      // .on('error', err => {
      //   show = true;
      //   status = 'error';
      //   setTimeout(() => (show = false), 2000);
      //   if (err) {
      //     console.error('on-error', err);
      //     _sync_status.update(() => status);
      //     notifications.error($_('Remote database error'), $_(err.message) || $_(err.doc.message) || $_(err.doc.reason) || err.toString());
      //   }
      // });
    } else {
      status = 'error';
      _sync_status.update(() => 'error');
    }
  }

  let user = localStorage.getItem('remember_me') ? localStorage.getItem('logged_user') : sessionStorage.getItem('logged_user');

  if (user) {
    user = JSON.parse(user);
  }

  // The customer view window is display-only and must not touch the database (see Setup.ts);
  // the stored user/settings are enough there, and the main window owns DB access and backups.
  if (user?.id) {
    if (!isCustomerView) {
      user = await _user.$get(user.id);
    }
    AppUser.update(() => user);
    delete user.hash;
    delete user.password;

    sessionStorage.setItem('logged_user', JSON.stringify(user));
    if (!isCustomerView) {
      push($location.replace('login', ''));
    }
  } else if (!isCustomerView) {
    localStorage.removeItem('remember_me');
    localStorage.removeItem('logged_user');
    sessionStorage.removeItem('logged_user');
    localStorage.setItem('previous_page', $location);
    setTimeout(() => push('/login'), 0);
  }
  if (!isCustomerView) {
    await _settings.$get();
  }

  if (isTauri() && !$location.includes('/customer_view')) {
    // Tauri
    listen('print-failed', async res => {
      // console.log('print-failed', res);
      notifications.error($_('Error!'), $_(res.payload));
      let permissionGranted = await isPermissionGranted();
      if (!permissionGranted) {
        const permission = await requestPermission();
        permissionGranted = permission === 'granted';
      } else {
        sendNotification({ title: $_(res.payload) });
      }
    }).catch(err => error(err));
    listen<{ printer: string }>('print-sent', res => {
      notifications.info($_('Print sent'), res.payload.printer ? $_('Sending to') + ' ' + res.payload.printer : null);
    }).catch(err => error(err));
    listen<{ printer: string; file: string | null }>('received-print', res => {
      const { printer, file } = res.payload;
      notifications.success($_('Printed'), file ? $_('Saved to') + ' ' + file : printer ? $_('Printed on') + ' ' + printer : null);
    }).catch(err => error(err));

    appWindow.onCloseRequested(async e => {
      // Keep the window open until the backup is written; close_app then exits the app.
      e.preventDefault();
      let webview = await WebviewWindow.getByLabel('customer_view');
      if (webview) {
        await webview.destroy();
      }
      await backupDatabase(true, 'close');
      await close();
    });

    listen('change-page', async res => {
      if (res.payload == 'settings') {
        if (isLoggedIn) {
          await push('/settings');
        } else {
          notifications.info($_('Please login first.'));
          await push('/login');
        }
      } else if (res.payload == 'pos') {
        if (isLoggedIn) {
          await push('/pos');
        } else {
          notifications.info($_('Please login first.'));
          await push('/login');
        }
      } else if (res.payload == 'logs') {
        await openLogs();
      } else if ((res.payload == 'restore' || res.payload == 'backup') && !loggedUser?.admin) {
        // A backup holds every record (including password hashes) and a restore replaces them all.
        notifications.info($_('Only an admin can back up or restore data.'));
      } else if (res.payload == 'restore') {
        _state.update(s => ({ ...s, restore: true }));
      } else if (res.payload == 'backup') {
        let { done, filePath } = await backupDatabase();
        if (done) {
          notifications.success($_('Success!'), $_('Backup has been saved.') + ' (' + filePath + ')');
        }
      } else if (res.payload == 'relaunch') {
        await relaunch();
      } else if (res.payload == 'aboutapp') {
        _state.update(s => ({ ...s, about: true }));
      } else if (res.payload == 'updateapp') {
        await checkUpdateNow();
      } else if (res.payload == 'docs') {
        openNative(APP_DOCS);
      } else if (res.payload == 'website') {
        openNative(APP_WEBSITE);
      } else {
        if (isLoggedIn) {
          await push('/');
        } else {
          notifications.info($_('Please login first.'));
          await push('/login');
        }
      }
    })
      .then()
      .catch(err => error(err));
  }

  if (!isCustomerView) {
    let printers = await _printer.$all();
    _app_printers.set(printers);
  }
  // console.log(printers);

  if (isTauri() && !$location.includes('/customer_view')) {
    // setTimeout(() => {
    invoke('close_splashscreen').catch(err => error(err));
    // }, 1000);
    if (import.meta.env.PROD) {
      document.addEventListener('contextmenu', event => event.preventDefault());
    }
  }
  if (!isCustomerView) {
    setTimeout(async () => {
      await backupDatabase(true, 'open', 30);
    }, 30000);
  }

  let webview = isTauri() ? await WebviewWindow.getByLabel('customer_view') : null;
  if (webview) {
    await push('/#/customer_view');
    // destroy() closes without re-emitting close-requested (close() would loop back here)
    webview.listen('tauri://close-requested', async () => {
      await webview.destroy();
    });
  }
});

async function checkUpdateNow() {
  if (updateData.new) {
    confirmUpdate = true;
  } else if (updateData.current) {
    notifications.info('You are using the latest version.');
    return true;
  }
  const update = await check().catch(error => {
    notifications.error('Error!', error.toString().replace('Tauri ', ''));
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

function zoom(node, { duration, delay }) {
  return {
    duration,
    css: t => {
      const eased = expoOut(t);
      return `transition-delay: ${delay || 50}ms; transform: scale(${eased});`;
    },
  };
}

async function restoreBackup() {
  if (!loggedUser?.admin) {
    _state.update(s => ({ ...s, restore: false }));
    return;
  }
  form_errors = {};
  saving = true;
  try {
    if (!restore_file) {
      form_errors = { restore: $_('Please select the backup file to restore.') };
      return;
    }
    let docs = [];
    try {
      let bk: any = await prepareAttachment(restore_file);
      let data = JSON.parse(bk.data);
      docs = Array.isArray(data?.rows) ? data.rows.filter(r => r?.doc?.data).map(r => r.doc) : [];
    } catch (e) {
      error(String(e));
    }
    // Only fixed messages here: FormError renders HTML, and parser errors can quote the file.
    // Refuse files that would leave the app without an admin who can log in.
    if (!docs.some(d => d.data.table == 'users' && d.data.admin && d.data.active)) {
      form_errors = { restore: $_('This file is not a valid backup.') };
      return;
    }
    // reloadDB deletes the current database before importing, so keep a copy of it first.
    const safety = await backupDatabase(false, '', null, true);
    if (!safety?.done) {
      form_errors = { restore: $_('Could not back up the current data, restore cancelled.') };
      return;
    }
    let result = await reloadDB(docs);
    _state.update(s => ({ ...s, restore: false }));
    if (result?.success) {
      notifications.success($_('Success!'), $_('Backup restored! relaunching the application in 2 seconds.'));
      setTimeout(() => relaunch(), 2000);
    } else {
      notifications.error($_('Error!'), $_('Backup restored failed.') + ' ' + $_('Your previous data was saved to the Backups folder.'));
    }
  } finally {
    saving = false;
  }
}

function fileChanged(e) {
  restore_file = e.target.files[0];
  restore_filename = e.target.files[0].name;
}

async function prepareAttachment(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsText(file);
    let ext = file.name.split('.').pop();
    reader.onload = () => resolve({ ext, data: reader.result });
    reader.onerror = error => reject(error);
  });
}

function routeLoaded(e: any) {
  let adminRoutes = ['settings', 'users'];
  if (e.route != '/login' && e.route != '/register' && e.route != '/reset' && e.route != '/customer_view') {
    if (!isLoggedIn) {
      // if (!sessionStorage.getItem('logged_user')) {
      localStorage.setItem('previous_page', $location);
      push('/login');
      window.location.reload();
      return;
    } else if (!loggedUser.admin && adminRoutes.some(r => $location.includes(r))) {
      // if (previousPage && adminRoutes.some(r => previousPage.includes(r))) {
      if (previousPage) {
        replace(previousPage || '/');
        pop();
      } else {
        replace('/');
      }
      return;
    }
    previousPage = $location;
  }
}

async function loginWithHash(hash) {
  let res = await _user.$loginWithHash(hash);
  if (res && res.success) {
    AppUser.update(() => res.user);
    notifications.success($_('Success!'), $_('You are logged in as {{username}}.', { username: res.user.username }));
    replace('/');
    // replace($location);
    // window.location.reload();
  } else {
    hash = '';
    // notifications.error($_('Error!'), res?.message || 'Login failed.');
  }
}

async function authCode(e: any) {
  let hash = e.clipboardData.getData('text/plain');
  await loginWithHash(hash);
}

async function checkAuthCode(e: any) {
  if (e.keyCode === 13) {
    await loginWithHash(hash);
  } else {
    hash += e.key;
  }

  if (!detecting) {
    detecting = true;
    setTimeout(() => {
      if (hash.length > 26) {
        loginWithHash(hash);
      }
      hash = '';
      detecting = false;
    }, 200);
  }
}

async function minimize() {
  await appWindow?.minimize();
}
async function maximize() {
  // await invoke('maximize_window').catch(console.log);
  if (!appWindow) return;
  let is_max = await appWindow.isMaximized();
  if (is_max) {
    await appWindow.unmaximize();
  } else {
    await appWindow.maximize();
  }
}

async function close() {
  await invoke('close_app');
  // await appWindow.close();
  // await exit(1);
}

// Height of the custom title bar. Hidden (0) in macOS full screen; everything offset by it reads
// `--titlebar-height`, which animates (see app.css) so the bar and content slide together.
$: titlebarHeight = !$_win.is_tauri ? '0px' : $_win.is_mac ? ($_win.is_fullscreen ? '0px' : '1.75rem') : '2rem';
$: document.documentElement.style.setProperty('--titlebar-height', titlebarHeight);
// Topbar (65px) + content border (1px) + title bar
$: dheight = $_win.is_tauri ? 'calc(66px + var(--titlebar-height))' : '65px';
$: oheight = $_win.is_tauri ? `calc(${$_win.is_mac ? 204 : 203}px + var(--titlebar-height))` : '206px';

function cssVariables(node, variables) {
  setCssVariables(node, variables);

  return {
    update(variables) {
      setCssVariables(node, variables);
    },
  };
}
function setCssVariables(node, variables) {
  for (const name in variables) {
    node.style.setProperty(`--${name}`, variables[name]);
  }
}
</script>

<svelte:window on:keyup={checkAuthCode} on:paste={authCode} />

<div class="relative h-screen w-full overflow-hidden" use:cssVariables={{ dheight, oheight }}>
  {#if $_win.is_tauri && !$location.includes('/customer_view')}
    <div
      id="titlebar"
      class="fixed top-0 z-50 h-8 w-full bg-white transition-transform duration-300 ease-in-out select-none print:hidden {$_win.is_mac &&
      $_win.is_fullscreen
        ? 'pointer-events-none -translate-y-full'
        : ''}"
    >
      <!-- No translate class while visible: any translate makes this bar the containing block
           for position: fixed children, which would trap AppMenu's dialogs inside its 32px. -->
      <div
        class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b {$_win.is_focused
          ? 'bg-dark-100 dark:bg-dark-800'
          : 'bg-dark-100 dark:bg-dark-700'} text-dark-900 dark:text-dark-100"
      >
        {#if $_win.is_mac}
          <!-- <div class="w-[4.2rem]"></div> -->
        {:else}
          <AppMenu />
        {/if}
        <div
          data-tauri-drag-region
          style="-webkit-app-region: drag"
          class="{$_win.is_mac
            ? 'justify-around'
            : 'pl-12'} text-dark-900 dark:text-dark-100 flex h-8 grow cursor-default items-center text-center text-sm font-bold tracking-wide antialiased"
        >
          <!-- • -->
          {window.app_title}
        </div>
        {#if $_win.is_mac}
          <AppMenu />
        {:else}
          <div class="flex items-center">
            <button
              aria-label={$_('Minimize')}
              on:click={() => minimize()}
              class="text-dark-900 dark:text-dark-300 hover:bg-dark-200 flex h-8 w-12 items-center justify-center hover:text-black focus:ring-0 focus:outline-hidden dark:hover:bg-black dark:hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M18 12H6"></path>
              </svg>
            </button>
            <button
              aria-label={$_('Maximize')}
              on:click={() => maximize()}
              class="text-dark-900 dark:text-dark-300 hover:bg-dark-200 flex h-8 w-12 items-center justify-center hover:text-black focus:ring-0 focus:outline-hidden dark:hover:bg-black dark:hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                ></path>
              </svg>
            </button>
            <button
              aria-label={$_('Close')}
              on:click={() => close()}
              class="text-dark-900 dark:text-dark-300 hover:bg-error-600 flex h-8 w-12 items-center justify-center hover:text-white focus:ring-0 focus:outline-hidden"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
        {/if}
      </div>
    </div>
  {/if}

  {#if $location.includes('customer_view')}
    <div class="relative flex h-full overflow-hidden print:overflow-auto">
      <!-- <Router routes="{routes}" /> -->
      <CustomerView />
    </div>
  {:else}
    <div
      class="absolute top-(--titlebar-height) flex w-full flex-col items-stretch overflow-hidden"
      style="height: calc(100vh - var(--titlebar-height));"
    >
      <main
        scroll-region
        class="min-w-app flex w-full flex-1 grow flex-col items-stretch {$_win.is_tauri
          ? 'ring-dark-200 dark:ring-dark-700 ring-1'
          : ''} overflow-auto print:border-0"
        style="height: calc(100vh - var(--titlebar-height));"
      >
        {#if !isLoggedIn && ($location == '/login' || $location == '/register' || $location == '/reset')}
          <div class="relative flex overflow-hidden print:h-full print:overflow-auto">
            <Router routes={routes} />
          </div>
        {:else if isLoggedIn}
          <div
            class="dark:bg-dark-800 relative flex overflow-hidden bg-white print:h-full print:overflow-auto print:dark:bg-white"
            style="height: calc(100vh - var(--titlebar-height));"
          >
            <Sidebar />
            <div class="flex w-full flex-1 flex-col overflow-hidden print:h-full print:overflow-auto">
              <Topbar />
              {#if loggedUser && (!loggedUser.questions || loggedUser.questions.length < 1) && !$location.includes('/pos')}
                <a
                  use:link
                  href="/profile"
                  class="border-dark-200 dark:border-dark-700 print:dark:border-dark-200 flex justify-center border-b bg-yellow-100 px-4 py-2 text-sm focus:border-transparent focus:ring-0 focus:outline-hidden dark:bg-yellow-700 print:hidden"
                >
                  {$_('Please set your security questions.')}
                </a>
              {/if}
              {#if loggedUser && loggedUser.username == '_admin' && !$location.includes('/pos')}
                <a
                  use:link
                  href="/users?add=yes"
                  class="border-dark-200 dark:border-dark-700 print:dark:border-dark-200 flex justify-center border-b bg-yellow-100 px-4 py-2 text-sm focus:border-transparent focus:ring-0 focus:outline-hidden dark:bg-yellow-700 print:hidden"
                >
                  {@html $_('You are logged in as default <code class="ml-1">_admin</code>, please add new admin user.')}
                </a>
              {/if}
              <Router routes={routes} onRouteLoaded={routeLoaded} />
            </div>
          </div>
        {/if}
      </main>
    </div>
  {/if}
</div>

{#if $_state.restore && loggedUser?.admin}
  <div
    transition:fade|global={{ duration: 100 }}
    class="modal bg-dark-100 dark:bg-dark-800 dark:border-dark-700 fixed top-(--titlebar-height) right-0 bottom-0 left-0 z-50 flex items-center justify-center overflow-y-auto border-t p-6"
  >
    <div class="absolute top-0 right-0 block pt-4 pr-4">
      <button
        type="button"
        on:click={() => _state.update(s => ({ ...s, restore: false }))}
        class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 rounded-full bg-white p-2 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden print:hidden print:dark:bg-white"
      >
        <span class="sr-only">{$_('Close')}</span>
        <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>

    <div in:zoom|global={{ duration: 300, delay: 200 }} out:fade|global class="my-auto w-full max-w-lg p-6">
      <img class="mx-auto mb-6 block h-12 w-auto dark:hidden" src={window.app_logo.light} alt={window.app_title} />
      <img class="mx-auto mb-6 hidden h-12 w-auto dark:block" src={window.app_logo.dark} alt={window.app_title} />
      <div class="dark:bg-dark-900 w-full max-w-lg rounded-md bg-white p-6">
        <h2 class="text-center text-lg font-light tracking-wide">{$_('Restore Backup')}</h2>
        <h2 class="text-bold text-error-500 text-center text-sm">
          {$_('Restoring wrong file will destroy your database.')}<br />
          {$_('Please backup first to avoid any mishap.')}
        </h2>
        <div class="mt-4">
          <label for="restore_file" class="label mb-4"> {$_('Please select the backup file to restore.')} </label>
          <div class="mt-1 flex items-center">
            {#if restore_file}
              {restore_filename}
            {:else}
              <span class="h-10 w-10 overflow-hidden">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="text-dark-300 dark:text-dark-700 h-full w-full"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z"></path>
                  <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z"></path>
                  <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z"></path>
                </svg>
              </span>
            {/if}
            <input accept=".db" type="file" id="restore_file" class="hidden" on:change={fileChanged} />
            <button
              type="button"
              on:click={() => document.getElementById('restore_file').click()}
              class="dark:bg-dark-700 border-dark-300 text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-600 ml-5 rounded-md border bg-white px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden dark:border-transparent"
            >
              {$_('Browse')}
            </button>
          </div>
          <FormError errors={form_errors} key="restore" />
        </div>
        {#if restore_file}
          <div class="mt-6">
            <button type="button" on:click={() => restoreBackup()} disabled={saving} class="btn-default relative w-full">
              {$_('Restore')}
              {#if saving}
                <Loading imageOnly size="absolute top-0 my-2 right-2 ml-4 w-5 h-5" />
              {/if}
            </button>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

{#if show && status}
  <div
    class="fixed {$_win.is_mac
      ? 'right-10 h-7 w-7'
      : 'left-10 h-8 w-8'} pointer-events-none top-0 z-50 flex items-stretch justify-stretch transition-transform duration-300 ease-in-out {$_win.is_mac &&
    $_win.is_fullscreen
      ? '-translate-y-full'
      : 'translate-y-0'}"
  >
    {#if status}
      <div
        class="group pointer-events-auto relative flex h-full w-full items-center justify-center opacity-50 transition-all hover:opacity-100 print:hidden print:dark:hidden"
      >
        {#if status == 'active'}
          <svg
            fill="none"
            aria-hidden="true"
            viewBox="0 0 24 24"
            stroke="currentColor"
            class="h-4 w-4 text-green-600"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
        {:else if status == 'complete'}
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-green-600" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clip-rule="evenodd"
            ></path>
          </svg>
        {:else if status == 'paused'}
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
        {:else if status == 'error'}
          <svg xmlns="http://www.w3.org/2000/svg" class="text-error-600 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
            ></path>
          </svg>
        {:else if status == 'denied'}
          <svg xmlns="http://www.w3.org/2000/svg" class="text-error-600 h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clip-rule="evenodd"
            ></path>
          </svg>
        {/if}
        <div
          class="absolute top-0 hidden w-32 items-center group-hover:flex {$_win.is_mac
            ? 'right-full h-7 justify-end'
            : 'left-full h-8 justify-start'}"
        >
          <div
            class="bg-dark-200 dark:bg-dark-800 text-dark-700 dark:text-dark-300 cursor-default rounded-sm px-2 py-1 text-xs capitalize select-none"
          >
            {status ? status : 'Inactive'}
          </div>
        </div>
      </div>
    {/if}
  </div>
{/if}

{#if confirmUpdate}
  <Modal on:close={() => (confirmUpdate = false)} maxWidth="max-w-xs" closeable={true} backdrop={true}>
    <div class="-mt-2 mb-4">
      <h4 class="mb-2 text-lg font-bold">{$_('Update available')}</h4>
      <p class="mb-2 text-sm">
        {$_('You are using older version')} <code class="text-xs font-bold text-black">{updateData.current}</code>, {$_('a new version')}
        <code class="text-xs font-bold text-black">{updateData.new.version}</code>
        {$_('is available.')}
      </p>
      <p class="mb-2 text-sm">{$_('Do you want to install update now?')}</p>
    </div>
    <div slot="footer" class="flex flex-row-reverse">
      <button
        type="button"
        on:click={() => installUpdateNow()}
        class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-300 ml-3 inline-flex w-auto justify-center rounded-md border border-transparent px-4 py-2 text-sm font-bold text-white shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:shadow-none"
      >
        {$_('Yes, install now')}
      </button>
      <button
        type="button"
        on:click={() => (confirmUpdate = false)}
        class="border-dark-300 text-dark-700 hover:text-dark-500 focus:ring-primary-300 mt-0 inline-flex w-auto justify-center rounded-md border bg-white px-4 py-2 text-sm font-bold shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:shadow-none print:dark:bg-white"
      >
        {$_('No')}
      </button>
    </div>
  </Modal>
{/if}

{#if $_state.about}
  <Modal on:close={() => _state.update(s => ({ ...s, about: false }))} maxWidth="max-w-xs" closeable={true} backdrop={true}>
    <div class="my-3">
      <div class="mb-4 text-center text-sm">
        <img src="/icon.png" alt="POS" class="mx-auto mb-4 max-h-20 w-20 select-none focus:outline-hidden" />
        <h3 class="text-lg font-bold">{window.app_title}</h3>
        <button type="button" class="hover:text-primary-700 mb-2 text-sm" on:click={() => openNative(APP_WEBSITE)}>
          {APP_WEBSITE.replace('https://', '')}
        </button>
      </div>
      <pre class="text-center text-sm"><span class="bg-dark-200 dark:bg-dark-800 rounded-md px-4 py-2"
          >{$_('Version')}: <span class="font-bold">{version}</span></span
        ></pre>
      <!-- GPL-3.0 §5(d): interactive UIs should show copyright, no-warranty and licence notices -->
      <div class="text-dark-500 dark:text-dark-400 mt-6 space-y-0.5 text-center text-xs">
        <p>&copy; 2026 SmartPOS.co & contributors</p>
        <p>
          {$_('Licensed under')}
          <button type="button" class="hover:text-primary-700 underline" on:click={() => openNative(APP_LICENSE_URL)}>GPL-3.0</button>
          &middot; {$_('No warranty')}
        </p>
      </div>
    </div>
  </Modal>
{/if}

<Toast />
