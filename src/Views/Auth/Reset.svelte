<script lang="ts">
import { onMount } from 'svelte';
import { fade } from 'svelte/transition';
import { invoke } from '@tauri-apps/api/core';
import { link, push, replace } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _user } from '@stores/User';
import { _state } from '@stores/AppState';
import Loading from '@shared/Loading.svelte';
import Brand from '@components/Auth/Brand.svelte';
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
let form_errors = {};
// File-based recovery for admin accounts without security questions: { code, path }
let recovery: any = null;
let copied = '';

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
  recovery = null;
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
    if (user.admin) {
      await startRecovery();
    } else {
      form_errors = { username: $_('User have not set the security questions, please ask an admin to reset the password') };
    }
    loading = false;
    return form_errors;
  }
  loading = false;
  setTimeout(() => {
    document.getElementById('answer1').focus();
  }, 200);
}

// Shows a fresh one-time code each time, so a recovery file left behind from an earlier attempt
// can't be reused.
async function startRecovery() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 symbols, no 0/O or 1/I
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => alphabet[b & 31]).join('');
  try {
    const path = await invoke('recovery_file_path');
    recovery = { code: raw.slice(0, 4) + '-' + raw.slice(4), path };
  } catch (e) {
    form_errors = { username: $_('Account recovery is only available in the desktop app') };
  }
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    copied = text;
    setTimeout(() => (copied = ''), 1500);
  } catch (e) {}
}

function checkNewPassword() {
  if (!password || password.length < 6) {
    form_errors['password'] = $_('Password must be at least 6 characters long');
  }
  if (password && !confirm) {
    form_errors['confirm'] = $_('Password confirmation should not empty');
  } else if (password != confirm) {
    form_errors['confirm'] = $_('Passwords do not match');
  }
}

async function savePassword() {
  let res = await _user.$updatePassword(user.id, password);
  if (res.id) {
    notifications.success('Success!', 'User password has been reset.');
    push('/login');
  }
}

async function handleSubmit() {
  saving = true;
  form_errors = {};
  if (answer1 != user.questions[0].answer) {
    form_errors['answer1'] = $_('Wrong Answer, please type correct one');
  }
  if (answer2 != user.questions[1].answer) {
    form_errors['answer2'] = $_('Wrong Answer, please type correct one');
  }
  checkNewPassword();

  if (Object.keys(form_errors).length) {
    saving = false;
    return form_errors;
  }
  await savePassword();
  saving = false;
}

async function recover() {
  saving = true;
  form_errors = {};
  checkNewPassword();
  if (!Object.keys(form_errors).length) {
    // Rust checks the file and deletes it on success, so each code works once.
    const ok = await invoke('check_recovery_code', { code: recovery.code }).catch(() => false);
    if (ok) {
      await savePassword();
    } else {
      form_errors['recovery'] = $_('Recovery file not found, or it does not contain the code shown above');
    }
  }
  saving = false;
}
</script>

<svelte:head>
  <title>{$_('Reset Password')} - {window.app_title}</title>
</svelte:head>

<section class="relative z-30 w-full h-full min-h-screen">
  <div
    class="fixed inset-0 w-full h-full py-8 min-h-screen bg-dark-100 dark:bg-dark-800 print:dark:bg-white flex items-center justify-center overflow-auto border-t dark:border-dark-700"
  >
    <!-- <div class="absolute top-0 w-full h-full bg-dark-800 bg-no-repeat bg-cover" style="background-image: url(&quot;/images/bg_2.png&quot;);">
    </div> -->
    <div class="container m-auto px-4">
      <Brand />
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
                        bind:value={username}
                        class="input ltr:mr-4 rtl:ml-4"
                        placeholder={$_('Username')}
                      />
                    </div>
                    <button type="button" on:click={findUser} class="btn-secondary">
                      <span>{$_('Find')}</span>
                    </button>
                  </div>
                  <FormError errors={form_errors} key="username" />
                </div>
                {#if loading}
                  <Loading height="h-16" />
                {/if}
                <div>
                  {#if user && user.active && ((user.questions && user.questions.length) || recovery)}
                    <div transition:fade|global>
                      {#if recovery}
                        <div class="relative w-full mb-6 text-sm text-dark-700 dark:text-dark-300 space-y-3">
                          <p>
                            {user.questions && user.questions.length
                              ? $_('To show you have access to this computer, create a plain text file at this path:')
                              : $_(
                                  'This admin account has no security questions. To show you have access to this computer, create a plain text file at this path:'
                                )}
                          </p>
                          <div class="flex items-start gap-2">
                            <code class="flex-1 break-all select-all rounded-sm bg-dark-100 dark:bg-dark-800 px-2 py-1 text-xs">
                              {recovery.path}
                            </code>
                            <button type="button" class="btn-secondary text-xs" on:click={() => copy(recovery.path)}>
                              {copied == recovery.path ? $_('Copied') : $_('Copy')}
                            </button>
                          </div>
                          <p>{$_('Put only this code in the file and save it, then set a new password below:')}</p>
                          <div class="flex items-center gap-2">
                            <code class="flex-1 select-all text-center text-2xl font-bold tracking-widest">{recovery.code}</code>
                            <button type="button" class="btn-secondary text-xs" on:click={() => copy(recovery.code)}>
                              {copied == recovery.code ? $_('Copied') : $_('Copy')}
                            </button>
                          </div>
                          <p class="text-xs text-dark-500 dark:text-dark-400">
                            {$_('The file is deleted after use, and the code changes each time you search again.')}
                          </p>
                          <FormError errors={form_errors} key="recovery" />
                          {#if user.questions && user.questions.length}
                            <button
                              type="button"
                              on:click={() => ((form_errors = {}), (recovery = null))}
                              class="text-xs text-dark-600 dark:text-dark-400 hover:underline focus:outline-hidden focus:ring-2 focus:ring-indigo-500 rounded-sm"
                            >
                              {$_('Answer the security questions instead')}
                            </button>
                          {/if}
                        </div>
                      {:else}
                        <div class="relative w-full mb-6">
                          <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="answer1">
                            {user.questions[0].question}
                          </label>
                          <input id="answer1" type="password" bind:value={answer1} class="input" placeholder={$_('Answer')} />
                          <FormError errors={form_errors} key="answer1" />
                        </div>
                        <div class="relative w-full mb-6">
                          <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="answer2">
                            {user.questions[1].question}
                          </label>
                          <input id="answer2" type="password" bind:value={answer2} class="input" placeholder={$_('Answer')} />
                          <FormError errors={form_errors} key="answer2" />
                        </div>
                        {#if user.admin}
                          <div class="relative w-full -mt-3 mb-6 text-right">
                            <button
                              type="button"
                              on:click={() => ((form_errors = {}), startRecovery())}
                              class="text-xs text-dark-600 dark:text-dark-400 hover:underline focus:outline-hidden focus:ring-2 focus:ring-indigo-500 rounded-sm"
                            >
                              {$_('Forgot the answers? Recover with a file')}
                            </button>
                          </div>
                        {/if}
                      {/if}

                      <div class="relative w-full mb-6">
                        <label class="block text-dark-600 dark:text-dark-400 text-xs font-bold mb-2" for="password">{$_('Password')}</label>
                        <input id="password" type="password" bind:value={password} class="input" placeholder={$_('Password')} />
                        <FormError errors={form_errors} key="password" />
                      </div>

                      <div class="relative w-full mb-6">
                        <label for="confirm" class="label"> {$_('Confirm Password')} </label>
                        <div class="mt-1">
                          <input
                            id="confirm"
                            class="input"
                            name="confirm"
                            type="password"
                            bind:value={confirm}
                            placeholder={$_('Confirm Password')}
                          />
                        </div>
                        <FormError errors={form_errors} key="confirm" />
                      </div>

                      <div class="relative text-center mt-6">
                        <button
                          on:click={recovery ? recover : handleSubmit}
                          disabled={saving}
                          class="btn-default w-full relative"
                          type="button"
                        >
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
                  class="text-dark-700 dark:text-dark-300 rounded-sm p-1 hover:underline focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                >
                  {$_('Login Now')}
                </a>
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
