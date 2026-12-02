<script lang="ts">
// Tauri
import { relaunch } from '@tauri-apps/plugin-process';

import { validate } from 'class-validator';
import { onDestroy, onMount } from 'svelte';
import { push, replace } from '@helpers/router';

import { _ } from '@app/i18n';
import { _db } from '@stores/Setup';
import { _user } from '@stores/User';
import Loading from '@shared/Loading.svelte';
import Brand from '@components/Auth/Brand.svelte';
import { _sync_status } from '@stores/AppData';
import { _state } from '@stores/AppState';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { _set_initial_data } from '@stores/AppData';
import { User } from '@models/User';

let timer: any;
let waiting = true;
let loading = false;
let user = {
  name: '',
  username: '_admin',
  password: '',
  confirm: '',
  admin: true,
  active: true,
  questions: [
    { question: '', answer: '' },
    { question: '', answer: '' },
  ],
};
let form_errors = {};

const syncEvent = _sync_status.subscribe(async status => {
  if (status == 'active' || status == 'change') {
    waiting = true;
  } else if (status == 'denied' || status == 'error') {
    waiting = false;
  } else if (status == 'paused' || status == 'complete') {
    const { users } = await _user.$total();
    if (users.length > 0) {
      notifications.info($_('Database synced!'), $_('Database has been synced.'));
      clearInterval(timer);
      push('/login');
      // window.location.href = '/#/login';
    }
  }
});
onDestroy(syncEvent);

onMount(async () => {
  // Accounts already exist: nothing to register here.
  const { users: existing } = await _user.$total();
  if (existing.length > 0) {
    replace('/login');
    return;
  }

  // @ts-ignore
  if ($_state.db_mode == 'live' && $_state.remote_db_url) {
    try {
      loading = true;
      // @ts-ignore
      let result = await _db.replicate.from($_state.remote_db_url);
      if (result.ok) {
        loading = false;
        const { users } = await _user.$total();
        if (users.length > 0) {
          notifications.info($_('Database synced!'), $_('Database has been synced.'));
          clearInterval(timer);
          push('/login');
          // window.location.href = '/#/login';
        }
      }
      setTimeout(() => {
        window.location.reload();
      }, 300000);
    } catch (err) {
      console.log(err);
    }
  }
  // @ts-ignore
  if ($_state.db_mode == 'local' && $_state.db_sync == '1' && $_state.remote_db_url) {
    timer = setInterval(async () => {
      const { users } = await _user.$total();
      if (users.length > 0) {
        notifications.info($_('Database synced!'), $_('Database has been synced.'));
        clearInterval(timer);
        push('/login');
        await relaunch();
        // window.location.href = '/#/login';
      }
    }, 2000);
    setTimeout(() => (waiting = false), 4000);
  } else {
    waiting = false;
  }
});

onDestroy(() => {
  clearInterval(timer);
});

// This page is reachable without logging in, so it only ever creates the first admin account on an
// empty database. Existing accounts are reset through the security-question flow (Reset.svelte).
async function handleSubmit() {
  const { users } = await _user.$total();
  if (users.length > 0) {
    clearInterval(timer);
    window.location.href = '/#/login';
    return;
  }

  user = new User(user);
  await validate(user).then(errors => {
    form_errors = {};

    if (errors.length > 0) {
      errors.map(
        vr =>
          (form_errors[vr.property] = Object.values(vr.constraints)
            .reverse()
            .map(e => e.charAt(0).toUpperCase() + e.slice(1))
            .join('<br>'))
      );
    }
    if (user.password && !user.confirm) {
      form_errors['confirm'] = $_('Password confirmation should not empty');
    } else if (user.password != user.confirm) {
      form_errors['confirm'] = $_('Passwords do not match');
    }
    return form_errors;
  });

  if (!Object.keys(form_errors).length) {
    delete user.confirm;
    await _set_initial_data();
    user.id = '_admin';
    let res = await _user.$create(user);
    if (res.id) {
      notifications.success($_('Success!'), $_('User has been saved.'));
      window.location.href = '/#/login';
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.message || JSON.stringify(res));
    }
  }
}
</script>

<svelte:head>
  <title>{$_('Register')} - {window.app_title}</title>
</svelte:head>

<section class="relative z-30 h-full w-full">
  <!-- <div class="absolute top-0 w-full h-full bg-dark-800 bg-no-repeat bg-cover" style="background-image: url(&quot;/images/bg_2.png&quot;);">
  </div> -->
  {#if waiting}
    <Loading height="h-full" size="h-24 w-24" />
  {:else if loading}
    <Loading
      height="h-full"
      size="h-24 w-24"
      message={$_('Synchronizing data, please wait it may take few minutes depending on your internet speed.')}
    />
  {:else}
    <div
      class="bg-dark-100 dark:bg-dark-800 dark:border-dark-700 fixed top-(--titlebar-height) bottom-0 flex w-full items-center justify-center overflow-auto border-t ltr:right-0 ltr:left-0 rtl:right-0 rtl:left-0 print:dark:bg-white"
    >
      <div class="container m-auto px-4 py-6">
        <Brand />
        <div class="dark:bg-dark-900 dark:border-dark-700 mx-auto w-full max-w-2xl rounded-lg border bg-white print:dark:bg-white">
          <div class="px-4 pt-4 sm:px-6">
            <form on:submit|preventDefault={handleSubmit} class="divide-dark-200 dark:divide-dark-700 divide-y">
              <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
                <div>
                  <div class="mt-4 grid grid-cols-1 gap-x-4 gap-y-6 md:grid-cols-6">
                    <div class="col-span-full">
                      <h3 class="text-lg leading-6 font-medium">{$_('Register')}</h3>
                      <p class="mt-1 text-sm">{$_('Please fill the form to register.')}</p>
                    </div>

                    <div class="md:col-span-3">
                      <label for="name" class="label"> {$_('Name')} </label>
                      <div class="mt-1">
                        <input type="text" bind:value={user.name} name="name" id="name" class="input" />
                      </div>
                      <FormError errors={form_errors} key="name" />
                    </div>

                    <div class="md:col-span-3">
                      <label for="username" class="label"> {$_('Username')} </label>
                      <div class="mt-1">
                        <input
                          readonly
                          type="text"
                          id="username"
                          class="input"
                          name="username"
                          autoCorrect="off"
                          autocomplete="off"
                          autocapitalize="off"
                          value={user.username}
                        />
                      </div>
                      <FormError errors={form_errors} key="username" />
                    </div>

                    <div class="md:col-span-3">
                      <label for="password" class="label"> {$_('Password')} </label>
                      <div class="mt-1">
                        <input type="password" bind:value={user.password} name="password" id="password" class="input" />
                      </div>
                      <FormError errors={form_errors} key="password" />
                    </div>

                    <div class="md:col-span-3">
                      <label for="confirm" class="label"> {$_('Confirm Password')} </label>
                      <div class="mt-1">
                        <input type="password" bind:value={user.confirm} name="confirm" id="confirm" class="input" />
                      </div>
                      <FormError errors={form_errors} key="confirm" />
                    </div>

                    <div class="col-span-full -mb-2">
                      <h3 class="text-lg leading-6 font-medium">{$_('Security')}</h3>
                      <p class="mt-1 text-sm">{$_('Please set security questions for you account.')}</p>
                    </div>

                    <div class="md:col-span-3">
                      <label for="question1" class="label"> {$_('Question 1')} </label>
                      <div class="mt-1">
                        <input type="text" class="input" id="question1" name="question1" bind:value={user.questions[0].question} />
                      </div>
                    </div>

                    <div class="md:col-span-3">
                      <label for="answer1" class="label"> {$_('Answer 1')} </label>
                      <div class="mt-1">
                        <input type="text" id="answer1" class="input" name="answer1" bind:value={user.questions[0].answer} />
                      </div>
                    </div>

                    <div class="md:col-span-3">
                      <label for="question2" class="label"> {$_('Question 2')} </label>
                      <div class="mt-1">
                        <input type="text" class="input" id="question2" name="question2" bind:value={user.questions[1].question} />
                      </div>
                    </div>

                    <div class="md:col-span-3">
                      <label for="answer2" class="label"> {$_('Answer 2')} </label>
                      <div class="mt-1">
                        <input type="text" class="input" id="answer2" name="answer2" bind:value={user.questions[1].answer} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="-mx-6 px-6 py-4">
                <div class="flex justify-end">
                  <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  {/if}
</section>
