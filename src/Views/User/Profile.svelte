<script lang="ts">
import { fly } from 'svelte/transition';
import { onMount, onDestroy } from 'svelte';
import { error } from '@tauri-apps/plugin-log';
import { push, link } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _user } from '@stores/User';
import { AppUser } from '@stores/AppUser';
import Loading from '@shared/Loading.svelte';
import { notifications } from '@stores/Notifications';

let user: any;
let error_msg: any;
let profile: any;
let answer1: any;
let answer2: any;
let question1: any;
let question2: any;
let email: any;
let phone: any;
let address: any;
let loading = false;

const unUser = AppUser.subscribe(u => {
  user = u;
  if (!u) {
    setTimeout(() => push('/login'), 10);
  }
});
onDestroy(unUser);

onMount(async () => {
  profile = await _user.$get(user.id);
  delete profile.hash;
  delete profile.password;
  email = profile.email || '';
  phone = profile.phone || '';
  address = profile.address || '';
  answer1 = profile.questions && profile.questions[0] ? profile.questions[0].answer : null;
  answer2 = profile.questions && profile.questions[1] ? profile.questions[1].answer : null;
  question1 = profile.questions && profile.questions[0] ? profile.questions[0].question : null;
  question2 = profile.questions && profile.questions[1] ? profile.questions[1].question : null;
});

async function handleSubmit() {
  error_msg = null;
  if (!question1 || !question2 || !answer1 || !answer2) {
    error_msg = $_('Security question fields are required.');
    return false;
  }
  profile.email = email;
  profile.phone = phone;
  profile.address = address;
  profile.questions = [
    { question: question1, answer: answer1 },
    { question: question2, answer: answer2 },
  ];
  // let res = await _user.$updateProfile(user.id, profile);
  // if (res && res.success) {
  //   notifications.success('Success!', 'You are successfully logged in.');
  // } else if {
  //   console.error(res);
  //   notifications.error('Error!', res.toString());
  // }
  _user
    .$updateProfile(user.id, profile)
    .then(res => {
      if (res && res.success) {
        AppUser.update(() => res.user);
        notifications.success($_('Success!'), $_('Profile has been saved.'));
      } else {
        notifications.error($_('Error!'), $_('Unknown error occurred.'));
      }
    })
    .catch(e => {
      error(e);
      notifications.error($_('Error!'), e.message || $_('Unknown error occurred.'));
    });
}
</script>

<svelte:head>
  <title>{$_('Profile')} - {window.app_title}</title>
</svelte:head>

<form
  id="page"
  autocomplete="off"
  class="page -mb-12"
  out:fly|global="{{ duration: 100, y: 25 }}"
  on:submit|preventDefault="{handleSubmit}"
  in:fly|global="{{ duration: 200, y: 25, delay: 100 }}">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0 py-2">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Profile')}</h1>
    </div>
    <div class="mt-4 flex sm:mt-0 sm:ml-4">
      <a
        use:link
        href="/change_password"
        class="order-0 inline-flex items-center px-4 py-2 border border-transparent shadow-xs text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 sm:order-1 sm:ml-3">
        {$_('Change Password')}
      </a>
    </div>
  </div>
  <div id="listings" class="flex-1 flex flex-col pb-4 items-stretch overflow-x-auto">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="px-6 py-4 space-y-6 divide-y divide-dark-200 dark:divide-dark-700">
        <div class="space-y-6 divide-y divide-dark-200 dark:divide-dark-700">
          <div>
            <p class="mt-1 text-sm">
              {$_('Please fill the form below to update profile.')}
            </p>

            <div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
              <!-- <div class="sm:col-span-6">
              <label for="photo" class="label"> Photo </label>
              <div class="mt-1 flex items-center">
                <span class="h-12 w-12 rounded-full overflow-hidden bg-dark-100">
                  <svg class="h-full w-full text-dark-300" fill="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z"
                    ></path>
                  </svg>
                </span>
                <button
                  type="button"
                  class="ml-5 bg-white dark:bg-dark-700 py-2 px-3 border border-dark-300 dark:border-transparent rounded-md shadow-xs text-sm leading-4 font-medium text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-600 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500">-primary-
                  Change
                </button>
              </div>
            </div> -->

              <div class="sm:col-span-3">
                <label for="name" class="label"> {$_('Name')} </label>
                <div class="mt-1">
                  <input
                    type="text"
                    value="{user.name}"
                    name="name"
                    readonly
                    id="name"
                    class="input focus:ring-0 focus:border-transparent" />
                </div>
              </div>

              <div class="sm:col-span-3">
                <label for="username" class="label"> {$_('Username')} </label>
                <div class="mt-1">
                  <input
                    readonly
                    type="text"
                    id="username"
                    name="username"
                    value="{user.username}"
                    class="input {user.username == '_admin' ? 'disabled' : ''}" />
                </div>
              </div>

              <div class="sm:col-span-3">
                <label for="email" class="label"> {$_('Email Address')} </label>
                <div class="mt-1">
                  <input bind:value="{email}" id="email" name="email" type="email" class="input" />
                </div>
              </div>

              <div class="sm:col-span-3">
                <label for="phone" class="label"> {$_('Phone')} </label>
                <div class="mt-1">
                  <input bind:value="{phone}" id="phone" type="text" name="phone" class="input" />
                </div>
              </div>

              <div class="sm:col-span-6">
                <label for="about" class="label"> {$_('Address')} </label>
                <div class="mt-1">
                  <textarea bind:value="{address}" id="about" name="about" rows="3" class="input block w-full sm:text-sm"></textarea>
                </div>
              </div>
            </div>
            <!-- </div> -->

            <div class="pt-8">
              <div>
                <h3 class="text-lg leading-6 font-medium">{$_('Security')}</h3>
                <p class="mt-1 text-sm">{$_('Please set security questions for you account.')}</p>
              </div>
              {#if error_msg}
                <div class="my-6 rounded-md bg-error-600 p-4 text-sm font-medium text-error-50">
                  {error_msg}
                </div>
              {/if}
              <div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                <div class="sm:col-span-3">
                  <label for="q1" class="label"> {$_('Question 1')} </label>
                  <div class="mt-1">
                    <input type="text" bind:value="{question1}" name="q1" id="q1" class="input" />
                  </div>
                </div>

                <div class="sm:col-span-3">
                  <label for="a1" class="label"> {$_('Answer for Q1')} </label>
                  <div class="mt-1">
                    <input type="password" bind:value="{answer1}" name="a1" id="a1" class="input" />
                  </div>
                </div>

                <div class="sm:col-span-3">
                  <label for="q2" class="label"> {$_('Question 2')} </label>
                  <div class="mt-1">
                    <input type="text" bind:value="{question2}" name="q2" id="q2" class="input" />
                  </div>
                </div>

                <div class="sm:col-span-3">
                  <label for="a2" class="label"> {$_('Answer for Q2')} </label>
                  <div class="mt-1">
                    <input type="password" bind:value="{answer2}" name="a2" id="a2" class="input" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
  {#if !loading}
    <div class="self-end w-full border-t border-dark-200 dark:border-dark-700 py-2 px-6">
      <div class="flex justify-end">
        <!-- <a use:link href="/products" class="btn-secondary"> {$_('Cancel')} </a> -->
        <button type="submit" class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Save')} </button>
      </div>
    </div>
  {/if}
</form>
