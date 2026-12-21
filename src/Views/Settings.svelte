<script lang="ts">
//Tauri
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { relaunch } from '@tauri-apps/plugin-process';
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';

import { parse } from 'qs';
import { fly } from 'svelte/transition';
import { validate } from 'class-validator';
import { onMount, onDestroy, tick } from 'svelte';
import { location, push, replace } from '@helpers/router';

import { _tax } from '@stores/Tax';
import { _db } from '@stores/Setup';
import Modal from '@shared/Modal.svelte';
import { Setting } from '@models/Setting';
import { AppUser } from '@stores/AppUser';
import Select from '@shared/Select.svelte';
import { _settings, _reset_data } from '@stores/AppData';
import Confirm from '@shared/Confirm.svelte';
import Loading from '@shared/Loading.svelte';
import { _category } from '@stores/Category';
import { _customer } from '@stores/Customer';
import { _, locale, locales } from '@app/i18n';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import countries from '@helpers/countries_states.json';
import CountryOption from '@shared/CountryOption.svelte';
import { clickOutside } from '@app/Helpers/clickOutside.js';
import { openNative, backupDatabase } from '@helpers/helpers';
import { addDemoPhotos, isDemoDataLoaded, loadDemoData } from '@helpers/DemoData';

let timer;
let interval;
let state: {};
let theme = '';
let taxes = [];
let country: {};
let logo = null;
let dark = false;
let deleting = 0;
let demo_progress: number | null = null;
let reset_modal = false;
let reset_text = '';
let resetting = false;
let loading = true;
let customers = [];
let categories = [];
let number = 120000;
let form_errors = {};
let date = new Date();
let attachments = [];
let old_locale = null;
let app_settings: any;
let pin: string = null;
let header_image = null;
let showModeMenu = false;
let checking_code = false;
let remote_backups = false;
let drive_setup = false;
let drive_error = '';
let authorization_code = '';
let permissionGranted = true;
let settings = new Setting();
let authorization_url: any = '';
let authorization_code_error = '';

const userSub = AppUser.subscribe(u => {
  if (!u || !u.admin) {
    replace($location);
  }
});
onDestroy(userSub);

onMount(async () => {
  if (window.localStorage.getItem('settings_saved')) {
    notifications.success($_('Success!'), $_('Settings has been saved.'));
    window.localStorage.removeItem('settings_saved');
  }
  if (window.localStorage.getItem('data_reset')) {
    notifications.success($_('Success!'), $_('Data has been reset. A backup was saved in the Backups folder.'));
    window.localStorage.removeItem('data_reset');
  }
  taxes = await _tax.$all();
  customers = await _customer.$all();
  categories = await _category.$all();
  app_settings = await _settings.$get();
  old_locale = app_settings.locale;
  settings.fromObject(app_settings);
  country = countries.find(c => c.iso2 == settings.country);
  state = country?.states.find(s => s.state_code == settings.state);
  if (settings.payment_methods.length < 1) {
    settings.payment_methods.push('');
  }

  if (isTauri() && !$location.includes('/customer_view')) {
    // Tauri
    listen('get_token', async res => {
      if (res.payload[0].includes('code=')) {
        let parsed = parse(res.payload[0].replace('GET', '').replace(' ', '').replace('/?', '').replace('?', ''));

        if (parsed.code) {
          authorization_code = parsed.code;
          checkDriveAuthCode();
        }
      }
    }).catch();
  }

  const permission = await requestPermission();
  permissionGranted = permission === 'granted';
  loading = false;
});

function toggleMode(mode) {
  theme = mode;
  document.documentElement.setAttribute('data-theme', theme);
}

async function deleteDatabase() {
  deleting = 1;
  await backupDatabase(false, '', null, true);
  interval = setInterval(() => (deleting = deleting < 5 ? deleting + 1 : deleting), 1000);
  timer = setTimeout(async () => {
    await _db.destroy();
    localStorage.removeItem('logged_user');
    sessionStorage.removeItem('logged_user');
    AppUser.update(() => null);
    clearTimeout(timer);
    clearInterval(interval);
    setTimeout(() => push('/login'), 100);
    setTimeout(() => (deleting = 0), 200);
  }, 5000);
}

async function addDemoData() {
  if (await isDemoDataLoaded()) {
    const photos = await addDemoPhotos();
    if (photos) {
      notifications.success($_('Success!'), $_('Product images have been added to {{x}} demo products.', { x: photos }));
    } else {
      notifications.info($_('Demo data'), $_('Demo data has already been loaded.'));
    }
    return;
  }
  demo_progress = 0;
  try {
    await loadDemoData($AppUser, p => (demo_progress = p));
    notifications.success($_('Success!'), $_('Demo data has been loaded.'));
    push('/');
  } catch (err) {
    console.error(err);
    notifications.error(
      $_('Error!'),
      ((err as Error)?.message || String(err)) + ' ' + $_('The demo data is incomplete, use Reset Data and load it again.')
    );
  } finally {
    demo_progress = null;
  }
}

const RESET_PHRASE = 'RESET DATA';

function openResetModal() {
  reset_text = '';
  reset_modal = true;
}

async function resetData() {
  if (reset_text.trim() !== RESET_PHRASE || resetting) return;
  reset_modal = false;
  resetting = true;
  try {
    const backup = await backupDatabase(false, '', null, true);
    if (!backup?.done) {
      throw new Error($_('Unable to back up the data, nothing has been deleted.'));
    }
    await _reset_data();
    // Reload so in-memory state (open register, held orders, caches) starts clean.
    window.localStorage.setItem('data_reset', '1');
    window.location.reload();
  } catch (err) {
    console.error(err);
    notifications.error($_('Error!'), (err as Error)?.message || String(err));
    resetting = false;
  }
}

async function cancelDeleteDatabase() {
  clearTimeout(timer);
  clearInterval(interval);
  deleting = 0;
}

function authDriveApp() {
  drive_error = '';
  drive_setup = true;
}

async function connectDrive() {
  settings.drive_client_id = (settings.drive_client_id || '').trim();
  settings.drive_client_secret = (settings.drive_client_secret || '').trim();
  if (!settings.drive_client_id || !settings.drive_client_secret) {
    drive_error = $_('Please provide the Google OAuth client ID and secret.');
    return;
  }
  await _settings.$update(settings, []);
  drive_setup = false;
  let url = await invoke('get_token_url', {
    clientId: settings.drive_client_id,
    clientSecret: settings.drive_client_secret,
  });
  remote_backups = true;
  authorization_url = url;
  await openNative(url);
  invoke('expose_server');
}

async function checkDriveAuthCode() {
  if (authorization_code) {
    checking_code = true;
    try {
      let res = await invoke('validate_token', {
        code: authorization_code,
        clientId: settings.drive_client_id,
        clientSecret: settings.drive_client_secret,
      });
      settings.drive_access_token = JSON.stringify(res);
      await _settings.$update(settings, attachments);
      remote_backups = false;
      notifications.success($_('Success!'), $_('You have connected the Google drive for backups.'));
    } catch (e) {
      authorization_code_error = String(e);
    } finally {
      checking_code = false;
    }
  } else {
    checking_code = false;
    authorization_code_error = $_('Please provide the authorization code.');
  }
}

async function askNotificationPermission() {
  let permissionGranted = await isPermissionGranted();
  if (!permissionGranted) {
    const permission = await requestPermission();
    permissionGranted = permission === 'granted';
  } else {
    sendNotification({
      title: 'Notifications Enabled',
      body: 'You have enabled notifications.',
    });
  }
}

function addPaymentMethod() {
  settings.payment_methods.push('');
  settings.payment_methods = settings.payment_methods;
}

// Logo dimensions must be between 200x60px and 400x200px, with a maximum size of 500kb.
const LOGO_MIN_WIDTH = 200;
const LOGO_MIN_HEIGHT = 60;
const LOGO_MAX_WIDTH = 1024;
const LOGO_MAX_HEIGHT = 250;
const LOGO_MAX_SIZE = 500;

function isLogoSizeValid(logoImg, size) {
  return (
    size <= LOGO_MAX_SIZE &&
    logoImg.naturalWidth >= LOGO_MIN_WIDTH &&
    logoImg.naturalWidth <= LOGO_MAX_WIDTH &&
    logoImg.naturalHeight >= LOGO_MIN_HEIGHT &&
    logoImg.naturalHeight <= LOGO_MAX_HEIGHT
  );
}

async function logoChanged(e) {
  logo = e.target.files[0];
  if (logo) {
    form_errors['photo'] = null;
    let size = Math.ceil(logo.size / Math.pow(1024, Math.floor(Math.log(logo.size) / Math.log(1024))));
    await tick();
    let logoImg = document.getElementById('logoImg');
    logoImg.src = URL.createObjectURL(logo);
    setTimeout(() => {
      if (!isLogoSizeValid(logoImg, size)) {
        document.getElementById('photo').value = '';
        logo = null;
        form_errors['photo'] = $_('Logo dimensions must be between 200x60px and 1000x250px and size of 500kb');
        document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }, 250);
  }
}

async function headerImageChanged(e) {
  header_image = e.target.files[0];
  if (header_image) {
    form_errors['header_image'] = null;
    let size = Math.ceil(header_image.size / Math.pow(1024, Math.floor(Math.log(header_image.size) / Math.log(1024))));
    await tick();
    let header_image_src = document.getElementById('header_image_src');
    header_image_src.src = URL.createObjectURL(header_image);
    setTimeout(() => {
      let maxW = 756 * 2;
      let maxH = 151 * 2;
      if (size > 1000 || header_image_src.naturalWidth > maxW || header_image_src.naturalHeight > maxH) {
        document.getElementById('header_image_src').value = '';
        form_errors['header_image'] = $_(`Maximum header image dimensions are 1512x302px and size of 1000kb`);
        // document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }, 250);
  }
}

async function prepareAttachment(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    let ext = file.name.split('.').pop();
    reader.onload = () => resolve({ ext, type: file.type, data: reader.result });
    reader.onerror = error => reject(error);
  });
}

async function removeAttachment(name) {
  try {
    let res = await _settings.$removeAttachment(name);
    if (res) {
      window.localStorage.setItem('settings_saved', '1');
      window.location.reload();
      return true;
    }
    notifications.error($_('Error!'), $_('Unable to delete the image.'));
  } catch (err) {
    console.error(err);
    notifications.error($_('Error!'), (err as Error)?.message || String(err));
  }
}

// Discards a newly picked image that has not been saved yet; the saved attachment (if any) is untouched.
function clearPendingImage(name) {
  if (name === 'logo') {
    logo = null;
    let input = document.getElementById('photo');
    if (input) input.value = '';
    form_errors['photo'] = null;
  } else {
    header_image = null;
    let input = document.getElementById('header_image');
    if (input) input.value = '';
    form_errors['header_image'] = null;
  }
}

async function handleSubmit() {
  form_errors = await validate(settings).then(errors => {
    form_errors = {};
    if (logo) {
      let logoImg = document.getElementById('logoImg');
      let size = Math.ceil(logo.size / Math.pow(1024, Math.floor(Math.log(logo.size) / Math.log(1024))));
      if (!isLogoSizeValid(logoImg, size)) {
        form_errors['photo'] = $_('Logo dimensions must be between 200x60px and 400x200px and size of 500kb');
        document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }
    if (errors.length > 0) {
      errors.map(
        vr =>
          (form_errors[vr.property] = Object.values(vr.constraints)
            .reverse()
            .map(e => e.charAt(0).toUpperCase() + e.slice(1))
            .join('<br>'))
      );
      document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
    return form_errors;
  });

  if (pin && (pin.toString().length < 4 || pin.toString().length > 6)) {
    form_errors['pin_code'] = $_('Pin code length must be 4 to 6 characters long');
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return form_errors;
  }

  if (logo) {
    attachments[0] = await prepareAttachment(logo);
  }
  if (header_image) {
    attachments[1] = await prepareAttachment(header_image);
  }
  if (!Object.keys(form_errors).length) {
    settings.pin_code = pin;
    settings.payment_methods = settings.payment_methods.filter(m => m);
    let res = await _settings.$update(settings, attachments);
    if (res.id) {
      app_settings = await _settings.$get();
      settings.fromObject(app_settings);
      settings.logo = app_settings.logo;
      settings.header_image = app_settings.header_image;
      localStorage.setItem('theme', settings.theme);
      locale.set(settings.locale);
      if (settings.theme == 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      document.documentElement.dir = app_settings.rtl ? 'rtl' : 'ltr';
      notifications.success($_('Success!'), $_('Settings has been saved.'));
      await invoke('save_config', { data: JSON.stringify(settings) });
      if (settings.locale != old_locale) {
        await relaunch();
      }
      if (attachments.length) {
        window.location.reload();
        window.localStorage.setItem('settings_saved', '1');
        return true;
      }
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  } else {
    notifications.error($_('Error!'), $_('Please fix the form errors!'));
  }
}
</script>

<svelte:head>
  <title>{$_('Settings')} - {window.app_title}</title>
</svelte:head>

<form
  id="page"
  autocomplete="off"
  class="page -mb-12"
  out:fly|global={{ duration: 100, y: 25 }}
  on:submit|preventDefault={handleSubmit}
  in:fly|global={{ duration: 200, y: 25, delay: 100 }}
>
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1 py-2">
      <h1 class="text-lg leading-6 font-medium sm:truncate">
        {$_('Settings')}
      </h1>
    </div>
    <div class="mt-4 flex items-center gap-4 sm:mt-0 sm:ml-4">
      {#if !settings.drive_access_token}
        <button
          type="button"
          on:click={authDriveApp}
          class="text-dark-400 hover:text-dark-500 hover:bg-dark-100 dark:hover:bg-dark-700 dark:hover:text-dark-300 flex items-center gap-2 rounded-md px-2 py-2 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden md:px-4"
        >
          <span class="sr-only">{$_('Enable Google Drive')}</span>

          <svg class="h-5 w-5" viewBox="0 0 94 94" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M10.7219 73.2906L14.4917 79.8021C15.275 81.1729 16.401 82.25 17.7229 83.0333L31.1865 59.7292H4.25937C4.25937 61.2469 4.65104 62.7646 5.43437 64.1354L10.7219 73.2906Z"
              fill="#0066DA"
            ></path>
            <path
              d="M47 32.3125L33.5365 9.00833C32.2146 9.79166 31.0885 10.8687 30.3052 12.2396L5.43437 55.3229C4.65104 56.6938 4.25937 58.2115 4.25937 59.7292H31.1865L47 32.3125Z"
              fill="#00AC47"
            ></path>
            <path
              d="M47 32.3125L60.4635 9.00833C59.1416 8.22499 57.6239 7.83333 56.0573 7.83333H37.9427C36.376 7.83333 34.8583 8.27395 33.5364 9.00833L47 32.3125Z"
              fill="#00832D"
            ></path>
            <path
              d="M62.8135 59.7292H31.1864L17.7229 83.0333C19.0448 83.8167 20.5625 84.2083 22.1292 84.2083H71.8708C73.4375 84.2083 74.9552 83.7677 76.2771 83.0333L62.8135 59.7292Z"
              fill="#2684FC"
            ></path>
            <path
              d="M76.2771 83.0333C77.599 82.25 78.725 81.1729 79.5083 79.8021L81.075 77.1094L88.5656 64.1354C89.3489 62.7646 89.7406 61.2469 89.7406 59.7292H62.8625L76.2771 83.0333Z"
              fill="#EA4335"
            ></path>
            <path
              d="M76.1302 33.7813L63.6948 12.2396C62.9115 10.8687 61.7854 9.79166 60.4635 9.00833L47 32.3125L62.8135 59.7292H89.6917C89.6917 58.2115 89.3 56.6938 88.5167 55.3229L76.1302 33.7813Z"
              fill="#FFBA00"
            ></path>
          </svg>
          <span class="hidden text-sm font-bold md:block">{$_('Enable Google Drive Backups')}</span>
        </button>
      {:else}
        <button
          type="button"
          on:click={authDriveApp}
          class="text-dark-400 hover:text-dark-500 hover:bg-dark-100 dark:hover:bg-dark-700 dark:hover:text-dark-300 flex items-center gap-2 rounded-md px-2 py-2 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden md:px-4"
        >
          <span class="sr-only">{$_('Enable Google Drive')}</span>

          <svg class="h-5 w-5" viewBox="0 0 94 94" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M10.7219 73.2906L14.4917 79.8021C15.275 81.1729 16.401 82.25 17.7229 83.0333L31.1865 59.7292H4.25937C4.25937 61.2469 4.65104 62.7646 5.43437 64.1354L10.7219 73.2906Z"
              fill="#0066DA"
            ></path>
            <path
              d="M47 32.3125L33.5365 9.00833C32.2146 9.79166 31.0885 10.8687 30.3052 12.2396L5.43437 55.3229C4.65104 56.6938 4.25937 58.2115 4.25937 59.7292H31.1865L47 32.3125Z"
              fill="#00AC47"
            ></path>
            <path
              d="M47 32.3125L60.4635 9.00833C59.1416 8.22499 57.6239 7.83333 56.0573 7.83333H37.9427C36.376 7.83333 34.8583 8.27395 33.5364 9.00833L47 32.3125Z"
              fill="#00832D"
            ></path>
            <path
              d="M62.8135 59.7292H31.1864L17.7229 83.0333C19.0448 83.8167 20.5625 84.2083 22.1292 84.2083H71.8708C73.4375 84.2083 74.9552 83.7677 76.2771 83.0333L62.8135 59.7292Z"
              fill="#2684FC"
            ></path>
            <path
              d="M76.2771 83.0333C77.599 82.25 78.725 81.1729 79.5083 79.8021L81.075 77.1094L88.5656 64.1354C89.3489 62.7646 89.7406 61.2469 89.7406 59.7292H62.8625L76.2771 83.0333Z"
              fill="#EA4335"
            ></path>
            <path
              d="M76.1302 33.7813L63.6948 12.2396C62.9115 10.8687 61.7854 9.79166 60.4635 9.00833L47 32.3125L62.8135 59.7292H89.6917C89.6917 58.2115 89.3 56.6938 88.5167 55.3229L76.1302 33.7813Z"
              fill="#FFBA00"
            ></path>
          </svg>
          <span class="hidden text-sm font-bold md:block">{$_('Connected')}</span>
        </button>
      {/if}
      <div class="relative inline-block text-left" use:clickOutside on:click_outside={() => (showModeMenu = false)}>
        <div>
          <button
            type="button"
            on:click={() => (showModeMenu = !showModeMenu)}
            class="text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-700 dark:focus:ring-dark-700 rounded-lg p-2.5 text-sm focus:outline-hidden {showModeMenu
              ? 'bg-dark-100 dark:bg-dark-700'
              : ''}"
          >
            {#if dark}
              <svg id="theme-toggle-dark-icon" class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"></path>
              </svg>
            {:else}
              <svg id="theme-toggle-light-icon" class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                ></path>
              </svg>
            {/if}
          </button>
        </div>
        {#if showModeMenu}
          <div
            transition:fly|global={{ y: 20, duration: 200 }}
            class="ring-dark-200 dark:ring-dark-800 dark:bg-dark-700 absolute mt-2 w-40 rounded-md bg-white shadow-lg ring-1 focus:outline-hidden ltr:right-0 ltr:origin-top-right rtl:left-0 rtl:origin-top-left"
            role="menu"
            aria-orientation="vertical"
            aria-labelledby="menu-button"
            tabindex="-1"
          >
            <div class="py-1" role="none">
              <button
                type="button"
                on:click={() => toggleMode('light')}
                class="text-dark-700 hover:bg-dark-100 dark:text-dark-200 dark:hover:bg-dark-800 flex w-full items-center gap-3 px-4 py-2 text-sm focus:ring-0 focus:outline-hidden {theme ==
                'light'
                  ? 'bg-dark-100 dark:bg-dark-800'
                  : ''}"
                role="menuitem"
                tabindex="-1"
                id="menu-item-0"
              >
                <svg
                  id="theme-toggle-light-icon"
                  class="h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                  ></path>
                </svg>
                {$_('Light')}
              </button>
              <button
                type="button"
                on:click={() => toggleMode('dark')}
                class="text-dark-700 hover:bg-dark-100 dark:text-dark-200 dark:hover:bg-dark-800 flex w-full items-center gap-3 px-4 py-2 text-sm focus:ring-0 focus:outline-hidden {theme ==
                'dark'
                  ? 'bg-dark-100 dark:bg-dark-800'
                  : ''}"
                role="menuitem"
                tabindex="-1"
                id="menu-item-1"
              >
                <svg id="theme-toggle-dark-icon" class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"></path>
                </svg>
                {$_('Dark')}
              </button>
              <button
                type="button"
                on:click={() => toggleMode('system')}
                class="text-dark-700 hover:bg-dark-100 dark:text-dark-200 dark:hover:bg-dark-800 flex w-full items-center gap-3 px-4 py-2 text-sm focus:ring-0 focus:outline-hidden {theme ==
                'system'
                  ? 'bg-dark-100 dark:bg-dark-800'
                  : ''}"
                role="menuitem"
                tabindex="-1"
                id="menu-item-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.804A1 1 0 0113 18H7a1 1 0 01-.707-1.707l.804-.804L7.22 15H5a2 2 0 01-2-2V5zm5.771 7H5V5h10v7H8.771z"
                    clip-rule="evenodd"
                  ></path>
                </svg>
                {$_('System')}
              </button>
            </div>
          </div>
        {/if}
      </div>

      {#if !permissionGranted}
        <button
          type="button"
          on:click|preventDefault={() => askNotificationPermission()}
          class="order-0 inline-flex items-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 sm:order-1 sm:ml-3"
        >
          {$_('Enable Notifications')}
        </button>
      {/if}
    </div>
  </div>
  <div id="listings" class="flex flex-1 flex-col items-stretch overflow-x-auto pb-4">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="divide-dark-200 dark:divide-dark-700 divide-y px-6 py-4">
        <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
          <div>
            <p class="mt-1 text-sm">
              {$_('Please fill the form below to update settings.')}
            </p>
            <!--
<div in:fly|global="{{ duration: 200, y: 25, delay: 100 }}" out:fly|global="{{ duration: 100, y: 25 }}" class="page -mb-12" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0 py-2">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Settings')}</h1>
    </div>
  </div>
  <div>
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <form
        on:submit|preventDefault="{handleSubmit}"
        autocomplete="off"
        class="px-6 py-4 divide-y divide-dark-200 dark:divide-dark-700">
        <div class="pb-6 divide-y divide-dark-200 dark:divide-dark-700">
          <div>
            <p class="mt-1 text-sm ">
              {$_('Please fill the form below to update settings.')}
            </p> -->

            <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-12">
              <div class="col-span-full">
                <label for="photo" class="label mb-4"> {$_('Logo')} </label>
                <div class="mt-1 flex items-center">
                  {#if logo}
                    <span class="logo flex items-center overflow-hidden rounded-md">
                      <img id="logoImg" src="#" alt="Logo" />
                    </span>
                  {:else if settings.logo}
                    <span class="logo flex items-center overflow-hidden rounded-md">
                      <img src={URL.createObjectURL(settings.logo)} alt="logo" />
                    </span>
                  {:else}
                    <span class="bg-dark-100 dark:bg-dark-900 h-12 w-14 overflow-hidden rounded-md">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke-width="1.5"
                        stroke="currentColor"
                        class="text-dark-300 dark:text-dark-600 h-full w-full"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M2.25 7.125C2.25 6.504 2.754 6 3.375 6h6c.621 0 1.125.504 1.125 1.125v3.75c0 .621-.504 1.125-1.125 1.125h-6a1.125 1.125 0 01-1.125-1.125v-3.75zM14.25 8.625c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v8.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 01-1.125-1.125v-8.25zM3.75 16.125c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v2.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 01-1.125-1.125v-2.25z"
                        ></path>
                      </svg>
                    </span>
                  {/if}
                  <input accept="image/*" type="file" id="photo" class="hidden" on:change={logoChanged} />
                  <button
                    type="button"
                    on:click={() => document.getElementById('photo').click()}
                    class="dark:bg-dark-700 border-dark-300 text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-600 rounded-md border bg-white px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden ltr:ml-5 rtl:mr-5 dark:border-transparent"
                  >
                    {$_('Change')}
                  </button>
                  {#if settings.logo}
                    <Confirm confirmText="Yes, delete" cancelText="No" let:confirm={confirmThis}>
                      <button
                        type="button"
                        on:click={() => confirmThis(() => removeAttachment('logo'))}
                        class="bg-error-600 text-error-50 hover:bg-error-550 dark:hover:bg-error-600 rounded-md border border-transparent px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden ltr:ml-5 rtl:mr-5"
                      >
                        {$_('Delete')}
                      </button>
                      <span slot="title">{$_('Delete logo?')}</span>
                      <span slot="description">
                        {$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the data?')}
                      </span>
                    </Confirm>
                  {:else if logo}
                    <button
                      type="button"
                      on:click={() => clearPendingImage('logo')}
                      class="bg-error-600 text-error-50 hover:bg-error-550 dark:hover:bg-error-600 rounded-md border border-transparent px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden ltr:ml-5 rtl:mr-5"
                    >
                      {$_('Delete')}
                    </button>
                  {/if}
                </div>
                <p class="mt-2 text-sm">
                  {$_('Logo dimensions must be between 200x60px and 400x200px and size of 500kb')}
                </p>
                <FormError errors={form_errors} key="photo" />
              </div>

              <div class="sm:col-span-6">
                <label for="company" class="label">
                  {$_('Business/Company name')}
                </label>
                <div class="mt-1">
                  <input type="text" bind:value={settings.company} name="company" id="company" class="input" />
                </div>
                <FormError errors={form_errors} key="company" />
              </div>

              <div class="sm:col-span-6">
                <label for="company_no" class="label">
                  {$_('Business/Company registration')}
                </label>
                <div class="mt-1">
                  <input type="text" bind:value={settings.company_no} name="company_no" id="company_no" class="input" />
                </div>
                <FormError errors={form_errors} key="company_no" />
              </div>

              <div class="sm:col-span-4">
                <label for="tax_number" class="label">
                  {$_('Tax Number')}
                </label>
                <div class="mt-1">
                  <input type="text" bind:value={settings.tax_number} name="tax_number" id="tax_number" class="input" />
                </div>
                <FormError errors={form_errors} key="tax_number" />
              </div>

              <div class="sm:col-span-4">
                <label for="email" class="label"> {$_('Email address')} </label>
                <div class="mt-1">
                  <input type="text" bind:value={settings.email} name="email" id="email" class="input" />
                </div>
                <FormError errors={form_errors} key="email" />
              </div>

              <div class="sm:col-span-4">
                <label for="phone" class="label"> {$_('Phone')} </label>
                <div class="mt-1">
                  <input type="text" bind:value={settings.phone} name="phone" id="phone" class="input" />
                </div>
                <FormError errors={form_errors} key="phone" />
              </div>

              <div class="sm:col-span-12">
                <label for="address" class="label">
                  {$_('Business/Company address')}
                </label>
                <div class="mt-1">
                  <textarea id="address" bind:value={settings.address} name="address" rows="3" class="input block w-full sm:text-sm"
                  ></textarea>
                </div>
                <FormError errors={form_errors} key="address" />
                <!-- <p class="mt-2 text-sm ">Write a few sentences address yourself.</p> -->
              </div>

              <div class="sm:col-span-6">
                <Select
                  id="country"
                  name="country"
                  label="Country"
                  labelKey="name"
                  valueKey="iso2"
                  searchable={true}
                  suggestions={countries}
                  value={settings.country}
                  on:update={e => {
                    settings.state = null;
                    country = e.detail;
                    settings.country = e.detail.iso2;
                  }}
                />
                <FormError errors={form_errors} key="country" />
              </div>
              {#if settings?.id ? settings?.state && country : true}
                <div class="sm:col-span-6">
                  <Select
                    id="state"
                    name="state"
                    label="State"
                    labelKey="name"
                    searchable={true}
                    valueKey="state_code"
                    bind:value={settings.state}
                    suggestions={country?.states || []}
                  />
                  <FormError errors={form_errors} key="state" />
                </div>
              {/if}

              <div class="border-dark-200 dark:border-dark-700 col-span-full mt-2 border-t pt-6">
                <h3 class="text-lg leading-6 font-medium">
                  {$_('App Settings')}
                </h3>
                <p class="mt-1 text-sm">
                  {$_('Please update general application settings.')}
                </p>
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="theme" class="label"> {$_('Theme')} </label>
                <div class="mt-1">
                  <select bind:value={settings.theme} id="theme" name="theme" class="input">
                    <option value="dark">{$_('Dark')}</option>
                    <option value="light">{$_('Light')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="theme" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="rtl" class="label"> {$_('Enable RTL')} </label>
                <div class="mt-1">
                  <select bind:value={settings.rtl} id="rtl" name="rtl" class="input">
                    <option value={false}>{$_('No')}</option>
                    <option value={true}>{$_('Yes')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="rtl" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="locale" class="label"> {$_('Locale')} </label>
                <div class="mt-1">
                  <select bind:value={settings.locale} id="locale" name="locale" class="input">
                    {#each locales as lang}
                      <option value={lang.value}>{lang.label}</option>
                    {/each}
                  </select>
                </div>
                <FormError errors={form_errors} key="locale" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="default_category" class="label">
                  {$_('Default category')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.default_category} id="default_category" name="default_category" class="input">
                    <option value=""></option>
                    {#each categories as category}
                      <option value={category.id}>{category.name}</option>
                    {/each}
                  </select>
                </div>
                <FormError errors={form_errors} key="default_category" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="default_customer" class="label">
                  {$_('Default customer')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.default_customer} id="default_customer" name="default_customer" class="input">
                    <option value=""></option>
                    {#each customers as customer}
                      <option value={customer.id}>{customer.name}</option>
                    {/each}
                  </select>
                </div>
                <FormError errors={form_errors} key="default_customer" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="default_order_tax" class="label">
                  {$_('Default order tax')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.default_order_tax} id="default_order_tax" name="default_order_tax" class="input">
                    <option value=""></option>
                    {#each taxes as tax}
                      <option value={tax.id}>{tax.name}</option>
                    {/each}
                  </select>
                </div>
                <FormError errors={form_errors} key="default_order_tax" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="rounding" class="label"> {$_('Rounding')} </label>
                <div class="mt-1">
                  <select bind:value={settings.rounding} id="rounding" name="rounding" class="input">
                    <option value="0">{$_('Disable')}</option>
                    <option value="0.05">{$_('Nearest 0.05')}</option>
                    <option value="0.10">{$_('Nearest 0.10')}</option>
                    <option value="0.50">{$_('Nearest 0.50')}</option>
                    <option value="1">{$_('Nearest 1.00')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="rounding" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="pos_item_grid" class="label">
                  {$_('POS item grid')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.pos_item_grid} id="pos_item_grid" name="pos_item_grid" class="input">
                    <option value="Name">{$_('Name')}</option>
                    <option value="Photo">{$_('Photo')}</option>
                    <option value="Both">{$_('Both')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="pos_item_grid" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="after_sale_page" class="label">
                  {$_('After sale page')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.after_sale_page} id="after_sale_page" name="after_sale_page" class="input">
                    <option value="POS">{$_('POS')}</option>
                    <option value="Receipt">{$_('Receipt')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="after_sale_page" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="auto_print" class="label">
                  {$_('Auto print receipts')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.auto_print} id="auto_print" name="auto_print" class="input">
                    <option value={false}>{$_('No')}</option>
                    <option value={true}>{$_('Yes')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="auto_print" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="rows_per_page" class="label">
                  {$_('Table display rows')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.rows_per_page} id="rows_per_page" name="rows_per_page" class="input">
                    <option value="10">10</option>
                    <option value="15">15</option>
                    <option value="20">20</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="rows_per_page" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="reference_format" class="label">
                  {$_('Reference format')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.reference_format} id="reference_format" name="reference_format" class="input">
                    <option value="ulid">{$_('ULID')}</option>
                    <option value="sequence">{$_('Sequence (00001, 00002…)')}</option>
                    <option value="random">{$_('Random number')}</option>
                  </select>
                </div>
                <!-- <p class="mt-1 text-xs">
                  {$_('For new sales, purchases, expenses, payments and keepings. Sequence counts per type.')}
                </p> -->
                <FormError errors={form_errors} key="reference_format" />
              </div>

              {#if settings.reference_format == 'random'}
                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="reference_random_digits" class="label">
                    {$_('Random reference digits')}
                  </label>
                  <div class="mt-1">
                    <select
                      bind:value={settings.reference_random_digits}
                      id="reference_random_digits"
                      name="reference_random_digits"
                      class="input"
                    >
                      <option value="5">5</option>
                      <option value="6">6</option>
                      <option value="7">7</option>
                      <option value="8">8</option>
                    </select>
                  </div>
                  <FormError errors={form_errors} key="reference_random_digits" />
                </div>
              {/if}

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="overselling" class="label">
                  {$_('Overselling')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.overselling} id="overselling" name="overselling" class="input">
                    <option value={false}>{$_('Disable')}</option>
                    <option value={true}>{$_('Enable')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="overselling" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="date_format" class="label">
                  {$_('Date format')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.date_format} id="date_format" name="date_format" class="input">
                    <option value="en-US">{date.toLocaleString('en-US')}</option>
                    <option value="en-UK">{date.toLocaleString('en-UK')}</option>
                    <option value="de-DE">{date.toLocaleString('de-DE')}</option>
                    <option value="ar-EG">{date.toLocaleString('ar-EG')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="date_format" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="pin_code" class="label">
                  {$_('POS pin code')}
                </label>
                <div class="mt-1">
                  <input type="password" bind:value={pin} name="pin_code" id="pin_code" class="input" />
                </div>
                <FormError errors={form_errors} key="pin_code" />
              </div>

              <div class="border-dark-200 dark:border-dark-700 col-span-full mt-2 flex items-center justify-between border-t pt-6">
                <div class="w-full">
                  <h3 class="text-lg leading-6 font-medium">
                    {$_('Payment methods')}
                  </h3>
                  <p class="mt-1 text-sm">
                    {$_('Please setup payment methods.')}
                  </p>
                </div>
                <button
                  type="button"
                  on:click={() => addPaymentMethod()}
                  class="inline-flex justify-center rounded-md p-2 text-sm font-medium"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="mr-2 -ml-1 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                  </svg>
                  {$_('Add')}
                </button>
              </div>

              {#each settings.payment_methods as payment_method, index}
                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="payment_methods{index}" class="label">
                    {$_('Payment method')}
                    {index + 1}
                  </label>
                  <div class="mt-1">
                    <input type="text" bind:value={settings.payment_methods[index]} id="payment_methods{index}" class="input" />
                  </div>
                  <!-- <FormError errors="{form_errors}" key="payment_methods" /> -->
                </div>
              {/each}

              <div class="border-dark-200 dark:border-dark-700 col-span-full mt-2 border-t pt-6">
                <h3 class="text-lg leading-6 font-medium">
                  {$_('Scale Barcode Settings')}
                </h3>
                <p class="mt-1 text-sm">
                  {$_('Please setup your weighing scale barcode.')}
                </p>
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="barcode_type" class="label">
                  {$_('Barcode contains')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.barcode_type} id="barcode_type" name="barcode_type" class="input">
                    <option value="Weight">{$_('Weight')}</option>
                    <option value="Price">{$_('Price')}</option>
                    <!-- <option value="Both">{$_('Both')}</option> -->
                  </select>
                </div>
                <FormError errors={form_errors} key="barcode_type" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="barcode_chars" class="label">
                  {$_('Barcode total characters')}
                </label>
                <div class="mt-1">
                  <input type="number" bind:value={settings.barcode_chars} name="barcode_chars" id="barcode_chars" class="input" />
                </div>
                <FormError errors={form_errors} key="barcode_chars" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="barcode_item_start" class="label">
                  {$_('Item code start position')}
                </label>
                <div class="mt-1">
                  <input
                    type="number"
                    class="input"
                    id="barcode_item_start"
                    name="barcode_item_start"
                    bind:value={settings.barcode_item_start}
                  />
                </div>
                <FormError errors={form_errors} key="barcode_item_start" />
              </div>

              <div class="sm:col-span-4 xl:col-span-3">
                <label for="barcode_item_length" class="label">
                  {$_('Number of characters in item code')}
                </label>
                <div class="mt-1">
                  <input
                    type="number"
                    class="input"
                    id="barcode_item_length"
                    name="barcode_item_length"
                    bind:value={settings.barcode_item_length}
                  />
                </div>
                <FormError errors={form_errors} key="barcode_item_length" />
              </div>

              {#if settings.barcode_type == 'Price'}
                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="barcode_price_start" class="label">
                    {$_('Price start position')}
                  </label>
                  <div class="mt-1">
                    <input
                      type="number"
                      class="input"
                      id="barcode_price_start"
                      name="barcode_price_start"
                      bind:value={settings.barcode_price_start}
                    />
                  </div>
                  <FormError errors={form_errors} key="barcode_price_start" />
                </div>

                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="barcode_price_length" class="label">
                    {$_('Number of characters in price')}
                  </label>
                  <div class="mt-1">
                    <input
                      type="number"
                      class="input"
                      id="barcode_price_length"
                      name="barcode_price_length"
                      bind:value={settings.barcode_price_length}
                    />
                  </div>
                  <FormError errors={form_errors} key="barcode_price_length" />
                </div>

                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="barcode_price_divide_by" class="label">
                    {$_('Price divide by')}
                  </label>
                  <div class="mt-1">
                    <input
                      type="number"
                      class="input"
                      id="barcode_price_divide_by"
                      name="barcode_price_divide_by"
                      bind:value={settings.barcode_price_divide_by}
                    />
                  </div>
                  <FormError errors={form_errors} key="barcode_price_divide_by" />
                </div>
              {:else}
                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="barcode_weight_start" class="label">
                    {$_('Weight start position')}
                  </label>
                  <div class="mt-1">
                    <input
                      type="number"
                      class="input"
                      id="barcode_weight_start"
                      name="barcode_weight_start"
                      bind:value={settings.barcode_weight_start}
                    />
                  </div>
                  <FormError errors={form_errors} key="barcode_weight_start" />
                </div>

                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="barcode_weight_length" class="label">
                    {$_('Number of characters in weight')}
                  </label>
                  <div class="mt-1">
                    <input
                      type="number"
                      class="input"
                      id="barcode_weight_length"
                      name="barcode_weight_length"
                      bind:value={settings.barcode_weight_length}
                    />
                  </div>
                  <FormError errors={form_errors} key="barcode_weight_length" />
                </div>

                <div class="sm:col-span-4 xl:col-span-3">
                  <label for="barcode_weight_divide_by" class="label">
                    {$_('Weight divide by')}
                  </label>
                  <div class="mt-1">
                    <input
                      type="number"
                      class="input"
                      id="barcode_weight_divide_by"
                      name="barcode_weight_divide_by"
                      bind:value={settings.barcode_weight_divide_by}
                    />
                  </div>
                  <FormError errors={form_errors} key="barcode_weight_divide_by" />
                </div>
              {/if}

              <div class="border-dark-200 dark:border-dark-700 col-span-full mt-2 border-t pt-6">
                <h3 class="text-lg leading-6 font-medium">
                  {$_('Currency & Number Format')}
                </h3>
                <p class="mt-1 text-sm">
                  {$_('Please configure your currency & number formatting.')}
                </p>
              </div>

              <div class="sm:col-span-6 xl:col-span-3">
                <label for="currency_code" class="label">
                  {$_('Currency code')}
                </label>
                <div class="mt-1">
                  <input
                    type="text"
                    bind:value={settings.currency_code}
                    name="currency_code"
                    id="currency_code"
                    class="input"
                    placeholder="USD"
                  />
                </div>
                <FormError errors={form_errors} key="currency_code" />
              </div>

              <div class="sm:col-span-6 xl:col-span-3">
                <label for="currency_display" class="label">
                  {$_('Currency display')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.currency_display} id="currency_display" name="currency_display" class="input">
                    <option value="symbol">{$_('Symbol')}</option>
                    <option value="code">{$_('Code')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="currency_display" />
              </div>

              <div class="sm:col-span-6 xl:col-span-3">
                <label for="number_format" class="label">
                  {$_('Number format')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.number_format} id="number_format" name="number_format" class="input">
                    <option value="en-US">{number.toLocaleString('en-US')}</option>
                    <option value="de-DE">{number.toLocaleString('de-DE')}</option>
                    <option value="ar-EG">{number.toLocaleString('ar-EG')}</option>
                    <option value="hi-IN">{number.toLocaleString('hi-IN')}</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="number_format" />
              </div>

              <div class="sm:col-span-6 xl:col-span-3">
                <label for="decimal_points" class="label">
                  {$_('Decimal points')}
                </label>
                <div class="mt-1">
                  <select bind:value={settings.decimal_points} id="decimal_points" name="decimal_points" class="input">
                    <option value="0">0</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="decimal_points" />
              </div>

              <div class="sm:col-span-6 xl:col-span-3">
                <label for="quantity_decimal_points" class="label">
                  {$_('Quantity decimal points')}
                </label>
                <div class="mt-1">
                  <select
                    class="input"
                    id="quantity_decimal_points"
                    name="quantity_decimal_points"
                    bind:value={settings.quantity_decimal_points}
                  >
                    <option value="0">0</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                  </select>
                </div>
                <FormError errors={form_errors} key="quantity_decimal_points" />
              </div>
            </div>

            <div class="border-dark-200 dark:border-dark-700 col-span-full mt-8 border-t pt-6">
              <div>
                <h3 class="text-lg leading-6 font-medium">{$_('Receipt')}</h3>
                <p class="mt-1 text-sm">
                  {$_('Configure receipt header & footer')}
                </p>
              </div>

              <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-12">
                <div class="sm:col-span-6 xl:col-span-3">
                  <label for="default_receipt" class="label">
                    {$_('Default POS Receipt')}
                  </label>
                  <div class="mt-1">
                    <select class="input" id="default_receipt" name="default_receipt" bind:value={settings.default_receipt}>
                      <option value="receipt">{$_('POS Printer Receipt')}</option>
                      <option value="a4">{$_('Desktop Printer Page (A4)')}</option>
                    </select>
                  </div>
                  <FormError errors={form_errors} key="default_receipt" />
                </div>
                <!-- <div class="sm:col-span-6 xl:col-span-3">
                  <label for="header_image" class="label">
                    {$_('Header Image for Desktop Printer (A4)')}
                  </label>
                  <div class="mt-1">
                    <select class="input" id="header_image" name="header_image" bind:value="{settings.header_image}">
                      <option value="receipt">{$_('POS Printer Receipt')}</option>
                      <option value="a4">{$_('Desktop Printer Page (A4)')}</option>
                    </select>
                  </div>
                  <FormError errors="{form_errors}" key="header_image" />
                </div> -->
              </div>

              <div class="col-span-full mt-6">
                <label for="header_image" class="label mb-4"> {$_('Header Image for Desktop Printer (A4)')} </label>
                {#if header_image}
                  <span class="header_image flex items-center overflow-hidden rounded-md">
                    <img
                      src="#"
                      alt="A4 Header"
                      id="header_image_src"
                      style="width: 756px; height: 151px;"
                      class="dark:border-dark-700 rounded-sm border"
                    />
                  </span>
                {:else if settings.header_image}
                  <span class="header_image flex items-center overflow-hidden rounded-md">
                    <img
                      alt="A4 Header"
                      style="width: 756px; height: 151px;"
                      class="dark:border-dark-700 rounded-sm border"
                      src={URL.createObjectURL(settings.header_image)}
                    />
                  </span>
                {/if}
                <FormError errors={form_errors} key="header_image" />
                <div class="mt-1 flex items-center">
                  {#if !header_image && !settings.header_image}
                    <span class="bg-dark-100 dark:bg-dark-900 h-12 w-14 overflow-hidden rounded-md">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke-width="1.5"
                        stroke="currentColor"
                        class="text-dark-300 dark:text-dark-600 h-full w-full"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                        ></path>
                      </svg>
                    </span>
                  {/if}
                  <input accept="image/*" type="file" id="header_image" class="hidden" on:change={headerImageChanged} />
                  <button
                    type="button"
                    on:click={() => document.getElementById('header_image').click()}
                    class="dark:bg-dark-700 border-dark-300 text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-600 rounded-md border bg-white px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden dark:border-transparent {!header_image &&
                    !settings.header_image
                      ? 'ltr:ml-5 rtl:mr-5'
                      : 'mt-4'}"
                  >
                    {$_('Change')}
                  </button>
                  {#if settings.header_image}
                    <Confirm confirmText="Yes, delete" cancelText="No" let:confirm={confirmThis}>
                      <button
                        type="button"
                        on:click={() => confirmThis(() => removeAttachment('header_image'))}
                        class="bg-error-600 text-error-50 hover:bg-error-550 dark:hover:bg-error-600 rounded-md border border-transparent px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden ltr:ml-5 rtl:mr-5 {!header_image &&
                        !settings.header_image
                          ? ''
                          : 'mt-4'}"
                      >
                        {$_('Delete')}
                      </button>
                      <span slot="title">{$_('Delete image?')}</span>
                      <span slot="description">
                        {$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the data?')}
                      </span>
                    </Confirm>
                  {:else if header_image}
                    <button
                      type="button"
                      on:click={() => clearPendingImage('header_image')}
                      class="bg-error-600 text-error-50 hover:bg-error-550 dark:hover:bg-error-600 mt-4 rounded-md border border-transparent px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden ltr:ml-5 rtl:mr-5"
                    >
                      {$_('Delete')}
                    </button>
                  {/if}
                </div>
              </div>

              <div class="mt-6 sm:col-span-12">
                <label for="receipt_header" class="label">
                  {$_('Receipt Header')}
                </label>
                <div class="mt-1">
                  <textarea
                    id="receipt_header"
                    bind:value={settings.receipt_header}
                    name="receipt_header"
                    rows="3"
                    class="input block w-full sm:text-sm"></textarea>
                </div>
                <FormError errors={form_errors} key="receipt_header" />
              </div>
              <div class="mt-6 sm:col-span-12">
                <label for="receipt_footer" class="label">
                  {$_('Receipt Footer')}
                </label>
                <div class="mt-1">
                  <textarea
                    id="receipt_footer"
                    bind:value={settings.receipt_footer}
                    name="receipt_footer"
                    rows="3"
                    class="input block w-full sm:text-sm"></textarea>
                </div>
                <FormError errors={form_errors} key="receipt_footer" />
              </div>
            </div>

            <!-- <div class="pt-6">
            <div>
              <h3 class="text-lg leading-6 font-medium">{$_('Others')}</h3>
              <p class="mt-1 text-sm ">
                {$_('Configure other settings for {{app}}', { app: window.app_title })}
              </p>
            </div>
            <div class="mt-6">
              <fieldset>
                <div class="mt-4 space-y-4">
                  <div class="relative flex items-start">
                    <div class="flex items-center h-5">
                      <input
                        type="checkbox"
                        class="checkbox"
                        id="notifications"
                        name="notifications"
                        bind:checked="{settings.notifications}" />
                    </div>
                    <div class="ltr:ml-3 rtl:mr-3 text-sm">
                      <label for="notifications" class="font-medium text-dark-700 dark:text-dark-300">{$_('Enable Notifications')}</label>
                      <p class="">{$_('Enable desktop notification for errors.')}</p>
                    </div>
                  </div>
                  <div class="relative flex items-start">
                    <div class="flex items-center h-5">
                      <input id="shortcuts" bind:checked="{settings.shortcuts}" name="shortcuts" type="checkbox" class="checkbox" />
                    </div>
                    <div class="ltr:ml-3 rtl:mr-3 text-sm">
                      <label for="shortcuts" class="font-medium text-dark-700 dark:text-dark-300">{$_('Enable Shortcuts')}</label>
                      <p class="">{$_('Enable shortcut keys for the application.')}</p>
                    </div>
                  </div>
                </div>
              </fieldset>
            </div>
          </div> -->

            <!-- </div> -->

            <!-- <div class="-mx-6 py-4 px-6">
          <div class="flex justify-end">
            <button type="button" on:click="{() => push('/')}" class="btn-secondary"> {$_('Cancel')} </button>
            <button type="submit" class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Save')} </button>
          </div>
        </div>
      </form>
    {/if}
  </div>
</div> -->
          </div>
        </div>
      </div>
    {/if}
  </div>
  {#if !loading}
    <div
      class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 flex w-full items-center justify-between self-end border-t px-6 pt-2 pb-2.5"
    >
      <div>
        {#if demo_progress !== null}
          <div class="flex items-center gap-2 text-sm font-medium">
            <svg class="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
            {$_('Loading demo data...')}
            {demo_progress}%
          </div>
        {:else if resetting}
          <div class="text-error-600 flex items-center gap-2 text-sm font-medium">
            <svg class="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
            {$_('Resetting data...')}
          </div>
        {:else}
          <div class="flex items-center gap-2">
            <Confirm confirmText={$_('Yes, load')} cancelText={$_('No')} let:confirm={confirmThis}>
              <button
                type="button"
                on:click={() => confirmThis(addDemoData)}
                class="text-primary-600 hover:bg-primary-600 hover:text-primary-100 rounded-md px-2 py-1 text-sm font-bold"
              >
                {$_('Load Demo Data')}
              </button>
              <span slot="title">{$_('Load demo data?')}</span>
              <span slot="description">
                {$_(
                  'Sample categories, products, customers, suppliers, purchases, sales, payments and expenses will be added to your data.'
                )}
              </span>
            </Confirm>
            <Confirm confirmText={$_('Yes, continue')} cancelText={$_('No')} let:confirm={confirmReset}>
              <button
                type="button"
                on:click={() => confirmReset(openResetModal)}
                class="text-error-600 hover:bg-error-600 hover:text-error-100 rounded-md px-2 py-1 text-sm font-bold"
              >
                {$_('Reset Data')}
              </button>
              <span slot="title">{$_('Reset all data?')}</span>
              <span slot="description">
                {$_(
                  'All products, categories, customers, suppliers, sales, purchases, payments, expenses, gift cards and registers will be deleted. Users, settings and printers are kept.'
                )}
              </span>
            </Confirm>
          </div>
        {/if}
        <!-- {#if deleting}
          <div class="text-sm font-medium flex items-center gap-2">
            {$_('Deleting in {{x}}', { x: 5 - deleting })}
            <button type="button" on:click="{cancelDeleteDatabase}" class="rounded-md py-1 px-2 hover:bg-dark-100 dark:hover:bg-dark-900">
              {$_('Cancel')}
            </button>
          </div>
        {:else}
          <Confirm confirmText="Yes, delete" cancelText="No" let:confirm="{confirmThis}">
            <button
              type="button"
              on:click="{() => confirmThis(deleteDatabase)}"
              class="rounded-md py-1 px-2 text-sm font-bold text-error-600 hover:bg-error-600 hover:text-error-100">
              {$_('Reset Data')}
            </button>
            <span slot="title">{$_('Delete all the data?')}</span>
            <span slot="description">{$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the data?')}</span>
          </Confirm>
        {/if} -->
      </div>
      <div class="flex justify-end">
        <button type="button" on:click={() => push('/')} class="btn-secondary">
          {$_('Cancel')}
        </button>
        <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
      </div>
    </div>
  {/if}
</form>

{#if reset_modal}
  <Modal on:close={() => (reset_modal = false)} maxWidth="max-w-md" closeable={true} backdrop={false}>
    <form on:submit|preventDefault={resetData} autocomplete="off">
      <h2 class="text-error-600 -mt-2 text-lg font-bold">{$_('Confirm data reset')}</h2>
      <p class="mt-2 text-sm">
        {$_('This cannot be undone. A backup file is saved in the Backups folder before the data is deleted.')}
      </p>
      <label for="reset_text" class="label mt-4 block">
        {$_('Type the text below to confirm')}: <strong class="font-mono select-none">{RESET_PHRASE}</strong>
      </label>
      <div class="mt-1">
        <!-- svelte-ignore a11y_autofocus -->
        <input id="reset_text" type="text" class="input" bind:value={reset_text} placeholder={RESET_PHRASE} spellcheck="false" autofocus />
      </div>
      <div class="mt-6 flex justify-end gap-3">
        <button type="button" class="btn-secondary" on:click={() => (reset_modal = false)}>{$_('Cancel')}</button>
        <button type="submit" class="btn-danger" disabled={reset_text.trim() !== RESET_PHRASE}>{$_('Reset Data')}</button>
      </div>
    </form>
  </Modal>
{/if}

{#if drive_setup}
  <Modal on:close={() => (drive_setup = false)} maxWidth="max-w-md" closeable={true} backdrop={false}>
    <div class="-mt-2">
      <h2 class="text-lg font-bold">{$_('Google Drive Backups')}</h2>
      <p class="mt-2 text-sm">
        {$_(
          'Create an OAuth client of type "Desktop app" in Google Cloud Console, enable the Google Drive API and paste the credentials below.'
        )}
        <button type="button" class="link" on:click={() => openNative('https://console.cloud.google.com/apis/credentials')}>
          console.cloud.google.com
        </button>
      </p>
    </div>
    <div class="mt-4">
      <label for="drive_client_id" class="label">{$_('Client ID')}</label>
      <div class="mt-1">
        <input id="drive_client_id" type="text" class="input" autocomplete="off" bind:value={settings.drive_client_id} />
      </div>
    </div>
    <div class="mt-4">
      <label for="drive_client_secret" class="label">{$_('Client Secret')}</label>
      <div class="mt-1">
        <input id="drive_client_secret" type="password" class="input" autocomplete="off" bind:value={settings.drive_client_secret} />
      </div>
    </div>
    {#if drive_error}
      <p class="text-error-500 mt-2 text-sm">{drive_error}</p>
    {/if}
    <button
      type="button"
      on:click={connectDrive}
      class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-300 mt-4 flex w-full justify-center rounded-md border border-transparent px-4 py-2 text-sm font-bold text-white shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:shadow-none"
    >
      {$_('Connect Google Drive')}
    </button>
  </Modal>
{/if}

{#if remote_backups}
  <Modal on:close={() => (remote_backups = false)} maxWidth="max-w-sm" closeable={true} backdrop={false}>
    <div class="-mt-2">
      <h2 class="text-lg font-bold">{$_('Authorization Code')}</h2>
    </div>
    <div>
      <label for="authorization_code" class="label">
        {$_('Please paste the authorization code below')}
      </label>
      <div class="mt-1">
        <textarea
          id="authorization_code"
          bind:value={authorization_code}
          name="authorization_code"
          rows="3"
          class="input block w-full sm:text-sm"></textarea>
      </div>

      {#if authorization_code_error}
        <p>{authorization_code_error}</p>
      {/if}

      <button
        type="button"
        disabled={checking_code}
        on:click={checkDriveAuthCode}
        class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-300 mt-4 flex w-full justify-center rounded-md border border-transparent px-4 py-2 text-sm font-bold text-white shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:shadow-none"
      >
        {$_('Submit')}
        {#if checking_code}
          <Loading imageOnly size="absolute top-0 my-2 ltr: right-2 rtl:left-2 ltr:ml-4 rtl:mr-4  w-5 h-5" />
        {/if}
      </button>
      <p class="mt-4 text-sm">
        {$_(
          'The url is opened in your browser, you can click the link below to open again or copy the url and paste in browser address bar.'
        )}<br />
        <button
          type="button"
          class="link mt-4 w-full overflow-auto font-mono break-all whitespace-normal"
          on:click={() => openNative(authorization_url)}
        >
          {authorization_url}
        </button>
      </p>
    </div>
  </Modal>
{/if}
