<script lang="ts">
import { pop } from 'svelte-spa-router';
import { validate } from 'class-validator';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { User } from '@models/User';
import { _user } from '@stores/User';
import { AppUser } from '@stores/AppUser';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
const done = () => dispatch('done');

export let user: any;
let form_errors = {};

onMount(() => {
  if (!$AppUser.admin) {
    pop();
  }
});

async function handleSubmit() {
  // class-validator only knows the rules of a User instance; a plain object (an existing user from
  // the list) fails as an "unknown value" with no field to show the error on.
  await validate(user instanceof User ? user : new User(user)).then(errors => {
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
    if (user.username == '_admin') {
      form_errors['username'] = $_('Username is reserved');
    }
    if (user.password && !user.confirm) {
      form_errors['confirm'] = $_('Password confirmation should not empty');
    } else if (user.password != user.confirm) {
      form_errors['confirm'] = $_('Passwords do not match');
    }
    return form_errors;
  });
  if (Object.keys(form_errors).length) {
    return form_errors;
  }

  user.username = user.username.toLowerCase();
  let exists = await _user.$findByUsername(user.username, true);
  if (exists) {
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
    let res;
    try {
      res = user.id ? await _user.$update(user.id, user) : await _user.$create(user);
    } catch (e) {
      notifications.error($_('Error!'), (e as Error)?.message || String(e));
      return;
    }
    if (res.id) {
      notifications.success($_('Success!'), $_('User has been saved.'));
      done();
      close();
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<div class="-m-6 relative z-40 flex-1 focus:outline-hidden">
  <div class="flex items-center justify-between border-b border-dark-200 dark:border-dark-700 py-4 px-4 sm:px-6">
    <h1 class="text-lg font-medium leading-6 sm:truncate">{user.id ? 'Edit User' : 'Add New User'}</h1>
    <button
      type="button"
      on:click={close}
      class="bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
    >
      <span class="sr-only">{$_('Close')}</span>
      <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
      </svg>
    </button>
  </div>

  <div class="pt-4 px-4 sm:px-6">
    <form on:submit|preventDefault={handleSubmit} autocomplete="off" class="divide-y divide-dark-200 dark:divide-dark-700">
      <div class="pb-6 divide-y divide-dark-200 dark:divide-dark-700">
        <div>
          <p class="mt-1 text-sm">{$_('Please fill the form to add new user.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input type="text" bind:value={user.name} name="name" id="name" class="input" />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="username" class="label"> {$_('Username')} </label>
              <div class="mt-1">
                <input type="text" bind:value={user.username} name="username" id="username" class="input lowercase" />
              </div>
              <FormError errors={form_errors} key="username" />
            </div>

            <div class="sm:col-span-3">
              <label for="password" class="label"> {$_('Password')} </label>
              <div class="mt-1">
                <input type="password" bind:value={user.password} step="0.01" name="password" id="password" class="input" />
              </div>
              <FormError errors={form_errors} key="password" />
            </div>

            <div class="sm:col-span-3">
              <label for="confirm" class="label"> {$_('Confirm Password')} </label>
              <div class="mt-1">
                <input type="password" bind:value={user.confirm} step="0.01" name="confirm" id="confirm" class="input" />
              </div>
              <FormError errors={form_errors} key="confirm" />
            </div>

            <div class="sm:col-span-6">
              <div class="relative flex items-start pb-2 gap-x-6">
                <div class="flex items-center">
                  <div class="flex items-center h-5">
                    <input type="checkbox" bind:checked={user.active} id="active" name="active" class="checkbox" />
                  </div>
                  <div class="ltr:ml-3 rtl:mr-3 text-sm">
                    <label for="active" class="font-medium text-dark-700 dark:text-dark-300">{$_('Active')}</label>
                  </div>
                </div>
                <div class="flex items-center">
                  <div class="flex items-center h-5">
                    <input type="checkbox" bind:checked={user.admin} id="admin" name="admin" class="checkbox" />
                  </div>
                  <div class="ltr:ml-3 rtl:mr-3 text-sm">
                    <label for="admin" class="font-medium text-dark-700 dark:text-dark-300">{$_('Admin')}</label>
                  </div>
                </div>
                <div class="flex items-center">
                  <div class="flex items-center h-5">
                    <input type="checkbox" bind:checked={user.manager} id="manager" name="manager" class="checkbox" />
                  </div>
                  <div class="ltr:ml-3 rtl:mr-3 text-sm">
                    <label for="manager" class="font-medium text-dark-700 dark:text-dark-300">{$_('Manager')}</label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="-mx-6 py-4 px-6">
        <div class="flex justify-end">
          <button type="button" class="btn-secondary" on:click={close}> {$_('Cancel')} </button>
          <button type="submit" class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Save')} </button>
        </div>
      </div>
    </form>
  </div>
</div>
