<script lang="ts">
import { onMount, tick } from 'svelte';
import { push, replace, link } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _rdb } from '@stores/Setup';
import { _user } from '@stores/User';
import { AppUser } from '@stores/AppUser';
import Loading from '@shared/Loading.svelte';
import Brand from '@components/Auth/Brand.svelte';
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

<section class="relative z-30 h-full w-full">
  {#if loading}
    <Loading fullscreen height="h-96" />
  {:else}
    <div
      class="bg-dark-100 dark:bg-dark-800 dark:border-dark-700 fixed top-(--titlebar-height) bottom-0 flex w-full items-center justify-center overflow-auto border-t ltr:right-0 ltr:left-0 rtl:right-0 rtl:left-0 print:dark:bg-white"
    >
      <!-- <div class="absolute top-0 w-full h-full bg-dark-800 bg-no-repeat bg-cover" style="background-image: url(&quot;/images/bg_2.png&quot;);">
  </div> -->
      <div class="container m-auto px-4 py-6">
        <Brand />
        <div class="flex h-full content-center items-center justify-center">
          <div class="w-full max-w-sm px-4">
            <div class="dark:bg-dark-900 relative mb-6 flex w-full min-w-0 flex-col rounded-lg border-0 bg-white wrap-break-word shadow-sm">
              <div class="flex-auto p-6">
                {#if error}
                  <div class="bg-error-600 text-error-50 mb-6 rounded-md p-4 text-sm font-medium">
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
                <form on:submit|preventDefault={handleSubmit} autocomplete="off">
                  <div class="relative mb-6 w-full">
                    <label class="text-dark-600 dark:text-dark-400 mb-2 block text-xs font-bold" for="username">{$_('Username')}</label>
                    <input
                      type="text"
                      id="username"
                      autoCorrect="off"
                      autocomplete="off"
                      autocapitalize="off"
                      bind:value={username}
                      class="input lowercase"
                      placeholder={$_('Username')}
                    />
                  </div>

                  <div class="relative mb-6 w-full">
                    <label class="text-dark-600 dark:text-dark-400 mb-2 block text-xs font-bold" for="password">{$_('Password')}</label>
                    <input id="password" type="password" bind:value={password} class="input" placeholder={$_('Password')} />
                  </div>
                  <div>
                    <label for="remember" class="inline-flex items-center">
                      <input bind:checked={remember} id="remember" type="checkbox" class="checkbox" />
                      <span class="text-dark-600 dark:text-dark-400 text-sm font-semibold ltr:ml-2 rtl:mr-2">{$_('Remember me')} </span>
                    </label>
                  </div>

                  <div class="mt-6 text-center">
                    <button type="submit" disabled={saving} class="btn-default relative w-full">
                      {$_('Sign In')}
                      {#if saving}
                        <Loading imageOnly size="absolute top-0 my-2 ltr: right-2 rtl:left-2 ltr:ml-4 rtl:mr-4  w-5 h-5" />
                      {/if}
                    </button>
                  </div>
                </form>
              </div>
            </div>
            <div class="relative mt-6 flex justify-center">
              <div class="text-dark-700 dark:text-dark-300">
                <small>
                  {$_('Forgot password?')}
                  <a
                    use:link
                    href="/reset"
                    class="text-dark-700 dark:text-dark-300 rounded-sm p-1 hover:underline focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  >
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
