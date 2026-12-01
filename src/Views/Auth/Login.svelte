<script lang="ts">
import { onMount, tick } from 'svelte';
import { push, replace, link } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _rdb } from '@stores/Setup';
import { _user } from '@stores/User';
import { AppUser } from '@stores/AppUser';
import Loading from '@shared/Loading.svelte';
import { _app_settings } from '@stores/AppData';
import { notifications } from '@stores/Notifications';

let error: any;
let hash: any;
let username: any;
let password: any;
let loading = true;
let saving = false;
let remember = localStorage.getItem('remember_me');

$: {
  if (remember) {
    localStorage.setItem('remember_me', remember);
  } else {
    localStorage.removeItem('remember_me');
  }
  if (hash && hash.length > 24) {
    loginWithHash(hash);
  }
}

onMount(async () => {
  let user = localStorage.getItem('remember_me') ? localStorage.getItem('logged_user') : sessionStorage.getItem('logged_user');

  if (user) {
    user = JSON.parse(user);
    setTimeout(() => push(localStorage.getItem('previous_page') ? localStorage.getItem('previous_page').replace('login', '') : '/'), 0);
  } else {
    const { users } = await _user.$total();
    if (users.length < 1) {
      replace('/register');
    }
    loading = false;
    await tick();
    setTimeout(() => {
      if (document.getElementById('username')) {
        document.getElementById('username').focus();
      }
    }, 400);
  }

  setTimeout(() => {
    loading = false;
    if (document.getElementById('username')) {
      document.getElementById('username').focus();
    }
  }, 1000);
});

async function loginWithHash(hash) {
  let res = await _user.$loginWithHash(hash);
  if (res && res.success) {
    // AppUser.signin(res.user);
    AppUser.update(() => res.user);
    notifications.success($_('Success!'), $_('You are successfully logged in.'));
    saving = false;
    replace('/');
  } else {
    hash = '';
    saving = false;
    error = res.message || '';
    // if (error) {
    //   notifications.error($_('Error!'), error || 'Login failed.');
    // }
  }
}

async function handleSubmit() {
  error = null;
  saving = true;
  let res = await _user.$login(username.toLowerCase(), password);
  if (res && res.success) {
    // AppUser.signin(res.user);
    AppUser.update(() => res.user);
    notifications.success($_('Success!'), $_('You are successfully logged in.'));
    saving = false;
    replace('/');
  } else {
    username = '';
    password = '';
    saving = false;
    error = res.message || '';
    if (error) {
      notifications.error($_('Error!'), error || 'Login failed!');
    }
  }
}
</script>

<svelte:head>
  <title>{$_('Login')} - {window.app_title}</title>
</svelte:head>

<section class="relative z-30 w-full h-full">
  {#if loading}
    <Loading fullscreen height="h-96" />
  {:else}
    <div
      class="fixed top-(--titlebar-height) ltr:right-0 rtl:left-0 ltr:left-0 rtl:right-0 bottom-0 w-full bg-dark-100 dark:bg-dark-800 print:dark:bg-white flex items-center justify-center overflow-auto border-t dark:border-dark-700">
      <!-- <div class="absolute top-0 w-full h-full bg-dark-800 bg-no-repeat bg-cover" style="background-image: url(&quot;/images/bg_2.png&quot;);">
  </div> -->
      <div class="container m-auto px-4 py-6">
        <h4 class="text-dark-800 dark:text-dark-100 py-2 px-4 mb-4 flex items-center justify-center text-3xl">
          {#if $_app_settings?.company}
            {#if $_app_settings.logo}
              <div class="logo mx-auto rounded-md overflow-hidden">
                <img src="{URL.createObjectURL($_app_settings.logo)}" alt="{$_app_settings.company}" class="w-full max-h-full max-w-full" />
              </div>
            {:else}
              <span class="font-bold">{$_app_settings.company}</span>
            {/if}
          {:else}
            <div class="logo">
              <img class="block dark:hidden w-full mx-auto max-h-full max-w-full" src="{window.app_logo.light}" alt="{window.app_title}" />
              <img class="hidden dark:block w-full mx-auto max-h-full max-w-full" src="{window.app_logo.dark}" alt="{window.app_title}" />
            </div>
          {/if}
        </h4>
        <div class="flex content-center items-center justify-center h-full">
          <div class="w-full max-w-sm px-4">
            <div class="relative flex flex-col min-w-0 wrap-break-word w-full mb-6 shadow-sm rounded-lg bg-white dark:bg-dark-900 border-0">
              <div class="flex-auto p-6">
                {#if error}
                  <div class="mb-6 rounded-md bg-error-600 p-4 text-sm font-medium text-error-50">
                    {error}
                  </div>
                {/if}
                <!-- <div class="bg-dark-50 dark:bg-black rounded-t-lg -mx-6 -mt-6 mb-6 px-6 pt-6 pb-1">
                  <div class="text-dark-700 dark:text-dark-300 mb-6 font-light">{$_('Sign in with code')}</div>
                  <form on:submit|preventDefault="{handleSubmit}" autocomplete="off">
                    <div class="relative w-full mb-6">
                      <input type="text" id="hash" bind:value="{hash}" class="input" placeholder="{$_('Barcode/QR Code')}" />
                    </div>
                  </form>
                </div> -->
                <!-- <div class="text-dark-700 dark:text-dark-300 mb-6 font-light">{$_('Sign in with username & password')}</div> -->
                <div class="text-dark-700 dark:text-dark-300 mb-6 font-light">
                  {$_('Please sign in to access {{x}} POS', { x: $_app_settings?.company })}
                </div>
                <form on:submit|preventDefault="{handleSubmit}" autocomplete="off">
                  <div class="relative w-full mb-6">
                    <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="username">{$_('Username')}</label>
                    <input
                      type="text"
                      id="username"
                      autoCorrect="off"
                      autocomplete="off"
                      autocapitalize="off"
                      bind:value="{username}"
                      class="input lowercase"
                      placeholder="{$_('Username')}" />
                  </div>

                  <div class="relative w-full mb-6">
                    <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="password">{$_('Password')}</label>
                    <input id="password" type="password" bind:value="{password}" class="input" placeholder="{$_('Password')}" />
                  </div>
                  <div>
                    <label for="remember" class="inline-flex items-center">
                      <input bind:checked="{remember}" id="remember" type="checkbox" class="checkbox" />
                      <span class="ltr:ml-2 rtl:mr-2 text-sm font-semibold text-dark-600 dark:text-dark-400">{$_('Remember me')} </span>
                    </label>
                  </div>

                  <div class="text-center mt-6">
                    <button type="submit" disabled="{saving}" class="btn-default w-full relative">
                      {$_('Sign In')}
                      {#if saving}
                        <Loading imageOnly size="absolute top-0 my-2 ltr: right-2 rtl:left-2 ltr:ml-4 rtl:mr-4  w-5 h-5" />
                      {/if}
                    </button>
                  </div>
                </form>
              </div>
            </div>
            <div class="flex justify-center mt-6 relative">
              <div class="text-dark-700 dark:text-dark-300">
                <small>
                  {$_('Forgot password?')}
                  <a
                    use:link
                    href="/reset"
                    class="text-dark-700 dark:text-dark-300 rounded-sm p-1 hover:underline focus:outline-hidden focus:ring-2 focus:ring-indigo-500">
                    {$_('Reset Now')}
                  </a>
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}
</section>
