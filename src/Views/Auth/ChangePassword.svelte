<script lang="ts">
import { fly } from 'svelte/transition';
import { push, link } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _user } from '@stores/User';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';

let password = { current: '', password: '', confirm: '' };
let form_errors = {};

async function handleSubmit() {
  if (!password.current || !password.password || !password.confirm) {
    form_errors['current'] = 'Current password is required';
    form_errors['password'] = 'New password is required';
    form_errors['confirm'] = 'Confirm password is required';
  }
  if (password.password != password.confirm) {
    form_errors['confirm'] = 'Passwords do not match.';
  }

  if (Object.keys(form_errors).length) {
    return form_errors;
  } else {
    let res = await _user.$changePassword(password.current, password.password);
    if (res.id || res.success) {
      notifications.success($_('Success!'), $_('New password has been saved.'));
      // replace('/logout');
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.message || res.toString());
    }
  }
}
</script>

<svelte:head>
  <title>{$_('Change Password')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1">
      <h1 class="text-lg leading-6 font-medium sm:truncate">{$_('Change Password')}</h1>
    </div>
    <div class="flex ltr:ml-4 rtl:mr-4 print:hidden print:dark:hidden">
      <a
        use:link
        href="/profile"
        class="bg-primary-600 hover:bg-primary-700 order-0 inline-flex items-center rounded-md border border-transparent px-4 py-2 text-sm font-medium text-white shadow-xs sm:order-1 sm:ml-3"
      >
        {$_('Profile')}
      </a>
    </div>
  </div>

  <div class="w-full">
    <div class="px-4 sm:px-6">
      <form on:submit|preventDefault={handleSubmit} autocomplete="off">
        <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
          <div class="mt-4 flex max-w-lg flex-col gap-6">
            <div class="col-span-full">
              <p class="mt-1 text-sm">{$_('Please fill the form to change password.')}</p>
            </div>

            <div class="md:col-span-3">
              <label for="current" class="label"> {$_('Current Password')} </label>
              <div class="mt-1">
                <input type="password" bind:value={password.current} name="current" id="current" class="input" />
              </div>
              <FormError errors={form_errors} key="current" />
            </div>

            <div class="md:col-span-3">
              <label for="password" class="label"> {$_('New Password')} </label>
              <div class="mt-1">
                <input type="password" bind:value={password.password} name="password" id="password" class="input" />
              </div>
              <FormError errors={form_errors} key="password" />
            </div>

            <div class="md:col-span-3">
              <label for="confirm" class="label"> {$_('Confirm Password')} </label>
              <div class="mt-1">
                <input type="password" bind:value={password.confirm} name="confirm" id="confirm" class="input" />
              </div>
              <FormError errors={form_errors} key="confirm" />
            </div>
          </div>
          <button type="submit" class="btn-default mt-6"> {$_('Change Password')} </button>
        </div>
      </form>
    </div>
  </div>
</div>
