<script lang="ts">
import { onMount } from 'svelte';
import { fade } from 'svelte/transition';
import { link, push, replace } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _db } from '@stores/Setup';
import { _user } from '@stores/User';
import { _state } from '@stores/AppState';
import Confirm from '@shared/Confirm.svelte';
import Loading from '@shared/Loading.svelte';
import { _app_settings } from '@stores/AppData';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';

let user: any;
let error: any;
let user_id: any;
let username: any;
let answer1: any;
let answer2: any;
let confirm: any;
let password: any;
let saving = false;
let loading = false;
let show_reg = false;
let show_reset = false;
let showHidden = false;
let form_errors = {};

onMount(async () => {
  let u = localStorage.getItem('remember_me') ? localStorage.getItem('logged_user') : sessionStorage.getItem('logged_user');

  if (u) {
    user = JSON.parse(u);
    setTimeout(() => push(localStorage.getItem('previous_page') ? localStorage.getItem('previous_page').replace('login', '') : '/'), 0);
  }

  setTimeout(() => {
    document.getElementById('username').focus();
  }, 200);
});

async function findUser() {
  loading = true;
  form_errors = {};
  user = await _user.$findByUsername(username, true);

  if (!user) {
    form_errors = { username: $_('User not found, please type correct username') };
    loading = false;
    return form_errors;
  }

  if (!user.active) {
    form_errors = { username: $_('User account is not active') };
    loading = false;
    return form_errors;
  } else if (!user.questions || !user.questions.length) {
    form_errors = { username: $_('User have not set the security questions') };
    loading = false;
    return form_errors;
  }
  loading = false;
  setTimeout(() => {
    document.getElementById('answer1').focus();
  }, 200);
}

async function handleSubmit() {
  saving = true;
  if (answer1 != user.questions[0].answer) {
    form_errors['answer1'] = $_('Wrong Answer, please type correct one');
  }
  if (answer2 != user.questions[1].answer) {
    form_errors['answer2'] = $_('Wrong Answer, please type correct one');
  }
  if (password.length < 6) {
    form_errors['password'] = $_('Password must be at least 6 character longs');
  }
  if (password && !confirm) {
    form_errors['confirm'] = $_('Password confirmation should not empty');
  } else if (password != confirm) {
    form_errors['confirm'] = $_('Passwords do not match');
  }

  if (Object.keys(form_errors).length) {
    saving = false;
    return form_errors;
  } else {
    let res = await _user.$updatePassword(user.id, password);
    if (res.id) {
      notifications.success('Success!', 'User password has been reset.');
      push('/login');
    }
    saving = false;
  }
}

async function destroyDB() {
  await _db.destroy();
  window.location.reload();
}

function handlerKeyDown(e: any) {
  if (e.altKey && e.ctrlKey && e.shiftKey && e.code == 'KeyN') {
    e.preventDefault();
    show_reg = true;
    return false;
  }
  if (e.altKey && e.ctrlKey && e.shiftKey && e.metaKey && e.code == 'KeyD') {
    e.preventDefault();
    show_reset = true;
    return false;
  }
  if (e.key === 'Escape') {
    show_reg = false;
    show_reset = false;
  }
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

<svelte:head>
  <title>{$_('Reset Password')} - {window.app_title}</title>
</svelte:head>

<!-- <svelte:body on:keydown="{handlerKeyDown}" /> -->
<svelte:window on:keydown="{keyDownEvent}" on:keyup="{keyUpEvent}" />

<section class="relative z-30 w-full h-full min-h-screen">
  <div
    class="fixed inset-0 w-full h-full py-8 min-h-screen bg-dark-100 dark:bg-dark-800 print:dark:bg-white flex items-center justify-center overflow-auto border-t dark:border-dark-700">
    <!-- <div class="absolute top-0 w-full h-full bg-dark-800 bg-no-repeat bg-cover" style="background-image: url(&quot;/images/bg_2.png&quot;);">
    </div> -->
    <div class="container m-auto px-4">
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
              <div class="text-dark-700 dark:text-dark-300 mb-6 font-bold">{$_('Reset your password')}</div>
              <form autocomplete="off">
                <div class="relative w-full mb-6">
                  <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="username">{$_('Username')}</label>
                  <div class="my-1 flex rounded-md shadow-xs">
                    <div class="relative flex items-stretch grow focus-within:z-10">
                      <input
                        type="text"
                        id="username"
                        autoCorrect="off"
                        autocomplete="off"
                        autocapitalize="off"
                        bind:value="{username}"
                        on:keydown="{handlerKeyDown}"
                        class="input ltr:mr-4 rtl:ml-4"
                        placeholder="{$_('Username')}" />
                    </div>
                    <button type="button" on:click="{findUser}" class="btn-secondary">
                      <span>{$_('Find')}</span>
                    </button>
                  </div>
                  <FormError errors="{form_errors}" key="username" />
                </div>
                {#if loading}
                  <Loading height="h-16" />
                {/if}
                <div>
                  {#if user && user.active && user.questions && user.questions.length}
                    <div transition:fade|global>
                      <div class="relative w-full mb-6">
                        <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="answer1"
                          >{user.questions[0].question}</label>
                        <input id="answer1" type="password" bind:value="{answer1}" class="input" placeholder="{$_('Answer')}" />
                        <FormError errors="{form_errors}" key="answer1" />
                      </div>
                      <div class="relative w-full mb-6">
                        <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="answer2"
                          >{user.questions[1].question}</label>
                        <input id="answer2" type="password" bind:value="{answer2}" class="input" placeholder="{$_('Answer')}" />
                        <FormError errors="{form_errors}" key="answer2" />
                      </div>

                      <div class="relative w-full mb-6">
                        <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="password">{$_('Password')}</label>
                        <input id="password" type="password" bind:value="{password}" class="input" placeholder="{$_('Password')}" />
                        <FormError errors="{form_errors}" key="password" />
                      </div>

                      <div class="relative w-full mb-6">
                        <label for="confirm" class="label"> {$_('Confirm Password')} </label>
                        <div class="mt-1">
                          <input
                            id="confirm"
                            class="input"
                            name="confirm"
                            type="password"
                            bind:value="{confirm}"
                            placeholder="{$_('Confirm Password')}" />
                        </div>
                        <FormError errors="{form_errors}" key="confirm" />
                      </div>

                      <div class="relative text-center mt-6">
                        <button on:click="{handleSubmit}" disabled="{saving}" class="btn-default w-full relative" type="button">
                          {$_('Reset')}
                          {#if saving}
                            <Loading imageOnly size="absolute top-0 my-2 ltr: right-2 rtl:left-2 ltr:ml-4 rtl:mr-4  w-5 h-5" />
                          {/if}
                        </button>
                      </div>
                    </div>
                  {/if}
                </div>
              </form>
            </div>
          </div>
          <div class="flex flex-col justify-center mt-6 relative">
            <div class="text-dark-700 dark:text-dark-300">
              <small>
                {$_('Remember password?')}
                <a
                  use:link
                  href="/login"
                  class="text-dark-700 dark:text-dark-300 rounded-sm p-1 hover:underline focus:outline-hidden focus:ring-2 focus:ring-indigo-500">
                  {$_('Login Now')}
                </a>
              </small>
            </div>
            <!-- {#if show_reg} -->
            {#if showHidden}
              <div class="flex justify-center mt-6 relative">
                <div class="text-dark-700 dark:text-dark-300">
                  <small>
                    <a
                      use:link
                      href="/register?force=force"
                      class="text-dark-700 dark:text-dark-300 rounded-sm p-1 hover:underline focus:outline-hidden focus:ring-2 focus:ring-indigo-500">
                      {$_('Reset default account')}
                    </a>
                  </small>
                </div>
              </div>
            {/if}
            <!-- {#if show_reset}
              <div class="flex justify-center mt-6 relative">
                <div class="text-dark-700 dark:text-dark-300">
                  <Confirm confirmText="Yes, delete" cancelText="No" let:confirm="{confirmThis}" on:close="{() => (show_reset = false)}">
                    <button
                      type="button"
                      on:click="{() => confirmThis(destroyDB)}"
                      class="rounded-sm px-2 py-1 text-error-600 bg-error-100 hover:bg-error-200 focus:z-10 flex items-center gap-x-2">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path
                          fill-rule="evenodd"
                          d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                          clip-rule="evenodd"></path>
                      </svg>
                      {$_('Reset All Data')}
                    </button>
                    <span slot="title">{$_('Destroy all data?')}</span>
                    <span slot="description"
                      >{$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the data?')}</span>
                  </Confirm>
                </div>
              </div>
            {/if} -->
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
