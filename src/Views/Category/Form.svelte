<script lang="ts">
import { pop } from 'svelte-spa-router';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { AppUser } from '@stores/AppUser';
import { _category } from '@stores/Category';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { SubCategory } from '@app/Models/SubCategory';
import { Category } from '@models/Category';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
// Passes the saved category so embedding forms (e.g. Product) can select it.
const done = (saved?: any) => dispatch('done', saved);

let form_errors = {};
export let category: any;
let subcategory_errors = [];

onMount(() => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
});

function addSubcategory() {
  category.subcategories = [...category.subcategories, new SubCategory()];
}

function removeSubcategory(i) {
  category.subcategories.splice(i, 1);
  category.subcategories = [...category.subcategories];
}

const trimCode = (code: any) => (code == null ? code : String(code).trim() || null);

async function handleSubmit() {
  category.code = trimCode(category.code);
  // Subcategory codes are left as stored: products reference subcategories by code.
  category.subcategories = category.subcategories || [];

  // Editing passes the stored (plain) object; class-validator only validates class instances and
  // otherwise fails with an "unknownValue" error that has no field, so save silently did nothing.
  form_errors = await validate(Object.assign(new Category(), category)).then(errors => {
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

    return form_errors;
  });
  await notifyUnshownErrors(form_errors);

  if (!form_errors.code && (await _category.$findByCode(category.code, category.id))) {
    form_errors = { ...form_errors, code: $_('Code is already exists') };
  }

  subcategory_errors = category.subcategories.map(async s => {
    let subcategory = await validate(Object.assign(new SubCategory(), s)).then(errors => {
      let subcategory = {};
      if (errors.length > 0) {
        errors.map(
          vr =>
            (subcategory[vr.property] = Object.values(vr.constraints)
              .reverse()
              .map(e => e.charAt(0).toUpperCase() + e.slice(1))
              .join('<br>'))
        );
      }
      return subcategory;
    });
    return subcategory;
  });
  subcategory_errors = await Promise.all(subcategory_errors).then(async values => values);

  // Subcategory codes must be unique within this category (products store the subcategory by code)
  const seen = new Set();
  category.subcategories.forEach((s, i) => {
    const code = trimCode(s.code);
    if (!code || subcategory_errors[i].code) return;
    if (seen.has(code)) {
      subcategory_errors[i] = { ...subcategory_errors[i], code: $_('Code is already exists') };
    }
    seen.add(code);
  });

  let error = subcategory_errors.find(e => {
    if (Object.keys(e).length) {
      return true;
    }
  });

  if (!error && !Object.keys(form_errors).length) {
    let res = category.id ? await _category.$update(category.id, category) : await _category.$create(category);
    if (res.id) {
      notifications.success($_('Success!'), $_('Category has been saved.'));
      done(res);
      close();
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<!-- <svelte:head>
  <title>{category.id ? 'Edit Category' : 'Add New Category'} - {window.app_title}</title>
</svelte:head> -->

<div class="relative z-40 -m-6 flex-1 focus:outline-hidden">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-6 py-4">
    <h1 class="text-lg leading-6 font-medium sm:truncate">
      {category.id ? 'Edit Category' : 'Add New Category'}
    </h1>
    <button
      type="button"
      on:click={close}
      class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden"
    >
      <span class="sr-only">{$_('Close')}</span>
      <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
      </svg>
    </button>
  </div>

  <div class="px-4 pt-4 sm:px-6">
    <form on:submit|preventDefault={handleSubmit} autocomplete="off" class="divide-dark-200 dark:divide-dark-700 divide-y">
      <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
        <div>
          <p class="mt-1 text-sm">{$_('Please fill the form to add new category.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input type="text" bind:value={category.name} name="name" id="name" class="input" />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="code" class="label"> {$_('Code')} </label>
              <div class="mt-1">
                <input type="text" bind:value={category.code} name="code" id="code" class="input" />
              </div>
              <FormError errors={form_errors} key="code" />
            </div>
          </div>

          {#each category.subcategories as subcategory, index}
            <div class="mt-6">
              <span class="bg-dark-100 dark:bg-dark-800 mt-12 rounded-md p-1 px-3 py-2 ltr:ml-3 rtl:mr-3 print:dark:bg-white">
                <h3 class="inline-flex items-center">
                  <span class="ltr:mr-2 rtl:ml-2">{$_('Subcategory_x', { x: index + 1 })}</span>
                  <button
                    aria-label={$_('Remove')}
                    type="button"
                    class="focus:ring-0 focus:outline-hidden"
                    on:click={() => {
                      removeSubcategory(index);
                    }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="-mr-1 h-4 w-5 pr-1" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fill-rule="evenodd"
                        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </button>
                </h3>
              </span>

              <div
                class="border-dark-200 dark:border-dark-800 -mt-3 grid grid-cols-1 gap-x-4 gap-y-6 rounded-lg border px-4 pt-8 pb-4 sm:grid-cols-6"
              >
                <div class="sm:col-span-3">
                  <label for="name" class="label"> {$_('Name')} </label>
                  <div class="mt-1">
                    <input type="text" bind:value={subcategory.name} name="name" id="name" class="input" />
                  </div>
                  <FormError errors={subcategory_errors && subcategory_errors[index] ? subcategory_errors[index] : {}} key="name" />
                </div>

                <div class="sm:col-span-3">
                  <label for="code" class="label"> {$_('Code')} </label>
                  <div class="mt-1">
                    <input type="text" bind:value={subcategory.code} name="code" id="code" class="input" />
                  </div>
                  <FormError errors={subcategory_errors && subcategory_errors[index] ? subcategory_errors[index] : {}} key="code" />
                </div>
              </div>
            </div>
          {/each}
        </div>
      </div>

      <div class="-mx-6 px-6 py-4">
        <div class="flex justify-between">
          <button type="button" class="btn-secondary" on:click={addSubcategory}> {$_('Add Subcategory')} </button>
          <div class="flex justify-end">
            <button type="button" class="btn-secondary" on:click={close}> {$_('Cancel')} </button>
            <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</div>
