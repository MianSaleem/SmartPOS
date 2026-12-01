<script lang="ts">
// Tauri
import { relaunch } from '@tauri-apps/plugin-process';

import { parse } from 'qs';
import { validate } from 'class-validator';
import { onDestroy, onMount } from 'svelte';
import { push, querystring } from '@helpers/router';

import { _ } from '@app/i18n';
import { _db } from '@stores/Setup';
import { _user } from '@stores/User';
import Loading from '@shared/Loading.svelte';
import { _sync_status } from '@stores/AppData';
import { _state } from '@stores/AppState';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { _app_settings, _set_initial_data } from '@stores/AppData';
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
let force = false;

$: {
  if ($querystring) {
    let parsed = parse($querystring);
    force = parsed.force ? parsed.force == 'force' : false;
  } else {
    force = false;
  }
  // console.info($_sync_status);
  // if ($_sync_status == 'denied' || $_sync_status == 'error') {
  //   waiting = false;
  // }
}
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

async function handleSubmit() {
  if (force) {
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
      user.id = '_admin';
      let du = await _user.$get('_admin');
      user = { ...du, ...user };
      let res = await _user.$update(user.id, user);
      if (res.id) {
        notifications.success($_('Success!'), $_('User has been saved.'));
        window.location.href = '/#/login';
      } else {
        console.log(res);
        notifications.error($_('Error!'), res.message || JSON.stringify(res));
      }
    }
  } else {
    const { users } = await _user.$total();
    if (users.length > 0) {
      notifications.info($_('Database synced!'), $_('Database has been synced.'));
      clearInterval(timer);
      push('/login');
      // await relaunch();
      window.location.reload();
      window.location.href = '/#/login';
    }

    user = new User(user);
    await validate(user).then(errors => {
      form_errors = {};
      console.log(errors);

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

    let res = await _user.$findByUsername(user.username);
    if (res.total_rows > 0) {
      if (!user.id) {
        form_errors = { username: $_('Username is already taken') };
        return form_errors;
      } else {
        let vu = await _user.$get(user.id);
        if (vu.username != user.username) {
          form_errors = { username: $_('Username is already taken') };
          return form_errors;
        }
      }
    }

    if (!Object.keys(form_errors).length) {
      delete user.confirm;
      let d = await _set_initial_data();
      user.id = '_admin';
      let res = await _user.$create(user);
      if (res.id) {
        notifications.success($_('Success!'), $_('User has been saved.'));
        // replace('/login');
        window.location.href = '/#/login';
      } else {
        console.log(res);
        notifications.error($_('Error!'), res.message || JSON.stringify(res));
      }
    }
  }
}
</script>

<svelte:head>
  <title>{$_('Register')} - {window.app_title}</title>
</svelte:head>

<section class="relative z-30 w-full h-full">
  <!-- <div class="absolute top-0 w-full h-full bg-dark-800 bg-no-repeat bg-cover" style="background-image: url(&quot;/images/bg_2.png&quot;);">
  </div> -->
  {#if waiting}
    <Loading height="h-full" size="h-24 w-24" />
  {:else if loading}
    <Loading
      height="h-full"
      size="h-24 w-24"
      message="{$_('Synchronizing data, please wait it may take few minutes depending on your internet speed.')}" />
  {:else}
    <div
      class="fixed top-(--titlebar-height) ltr:right-0 rtl:left-0 ltr:left-0 rtl:right-0 bottom-0 w-full bg-dark-100 dark:bg-dark-800 print:dark:bg-white flex items-center justify-center overflow-auto border-t dark:border-dark-700">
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
        <div class="w-full max-w-2xl mx-auto bg-white dark:bg-dark-900 print:dark:bg-white rounded-lg border dark:border-dark-700">
          <div class="pt-4 px-4 sm:px-6">
            <form on:submit|preventDefault="{handleSubmit}" class="space-y-6 divide-y divide-dark-200 dark:divide-dark-700">
              <div class="space-y-6 divide-y divide-dark-200 dark:divide-dark-700">
                <div>
                  <div class="mt-4 grid grid-cols-1 gap-y-6 gap-x-4 md:grid-cols-6">
                    <div class="col-span-full">
                      {#if force}
                        <h3 class="text-lg leading-6 font-medium">{$_('Reset user')}</h3>
                        <p class="mt-1 text-sm">{$_('Please fill the form to reset.')}</p>
                      {:else}
                        <h3 class="text-lg leading-6 font-medium">{$_('Register')}</h3>
                        <p class="mt-1 text-sm">{$_('Please fill the form to register.')}</p>
                      {/if}
                    </div>

                    <div class="md:col-span-3">
                      <label for="name" class="label"> {$_('Name')} </label>
                      <div class="mt-1">
                        <input type="text" bind:value="{user.name}" name="name" id="name" class="input" />
                      </div>
                      <FormError errors="{form_errors}" key="name" />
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
                          value="{user.username}" />
                      </div>
                      <FormError errors="{form_errors}" key="username" />
                    </div>

                    <div class="md:col-span-3">
                      <label for="password" class="label"> {$_('Password')} </label>
                      <div class="mt-1">
                        <input type="password" bind:value="{user.password}" name="password" id="password" class="input" />
                      </div>
                      <FormError errors="{form_errors}" key="password" />
                    </div>

                    <div class="md:col-span-3">
                      <label for="confirm" class="label"> {$_('Confirm Password')} </label>
                      <div class="mt-1">
                        <input type="password" bind:value="{user.confirm}" name="confirm" id="confirm" class="input" />
                      </div>
                      <FormError errors="{form_errors}" key="confirm" />
                    </div>

                    <div class="col-span-full -mb-2">
                      <h3 class="text-lg leading-6 font-medium">{$_('Security')}</h3>
                      <p class="mt-1 text-sm">{$_('Please set security questions for you account.')}</p>
                    </div>

                    <div class="md:col-span-3">
                      <label for="question1" class="label"> {$_('Question 1')} </label>
                      <div class="mt-1">
                        <input type="text" class="input" id="question1" name="question1" bind:value="{user.questions[0].question}" />
                      </div>
                    </div>

                    <div class="md:col-span-3">
                      <label for="answer1" class="label"> {$_('Answer 1')} </label>
                      <div class="mt-1">
                        <input type="text" id="answer1" class="input" name="answer1" bind:value="{user.questions[0].answer}" />
                      </div>
                    </div>

                    <div class="md:col-span-3">
                      <label for="question2" class="label"> {$_('Question 2')} </label>
                      <div class="mt-1">
                        <input type="text" class="input" id="question2" name="question2" bind:value="{user.questions[1].question}" />
                      </div>
                    </div>

                    <div class="md:col-span-3">
                      <label for="answer2" class="label"> {$_('Answer 2')} </label>
                      <div class="mt-1">
                        <input type="text" class="input" id="answer2" name="answer2" bind:value="{user.questions[1].answer}" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="-mx-6 py-4 px-6">
                <div class="flex justify-end">
                  {#if force}
                    <button type="button" class="mr-3 btn-seconadry" on:click="{() => push('/reset')}"> {$_('Cancel')} </button>
                  {/if}
                  <button type="submit" class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Save')} </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  {/if}
</section>
