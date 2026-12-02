<script lang="ts">
import { pop } from 'svelte-spa-router';
import { fly } from 'svelte/transition';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Printer } from '@models/Printer';
import { createEventDispatcher, onMount } from 'svelte';
import { open } from '@tauri-apps/plugin-dialog';

import { _ } from '@app/i18n';
import { AppUser } from '@stores/AppUser';
import { _printer } from '@stores/Printer';
import Select from '@shared/Select.svelte';
import { _app_printers } from '@stores/AppState';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
const done = () => dispatch('done');

let type = null;
let encoding = null;
let form_errors = {};
export let printer: any;
let types = [
  { value: 'Shared', label: 'Shared' },
  { value: 'Network', label: 'Network' },
  { value: 'File', label: 'File' },
];

async function chooseFolder() {
  const folder = await open({ directory: true, multiple: false, defaultPath: printer.file_path || undefined });
  if (typeof folder === 'string') {
    printer.file_path = folder;
  }
}
let encodings = [
  { label: 'UTF-8', value: 'UTF-8' },
  { label: 'UTF-16', value: 'UTF-16' },
];

onMount(() => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
  if (printer.id) {
    type = types.find(t => t.value == printer.type);
    encoding = encodings.find(e => e.value == printer.encoding);
  } else {
    type = { value: 'Shared', label: 'Shared' };
    encoding = { value: 'UTF-8', label: 'UTF-8' };
  }
});

async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Printer(), printer)).then(errors => {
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

  if (!Object.keys(form_errors).length) {
    let res = printer.id ? await _printer.$update(printer.id, printer) : await _printer.$create(printer);
    if (res.id) {
      let printers = await _printer.$all();
      _app_printers.set(printers);
      notifications.success($_('Success!'), $_('Printer has been saved.'));
      done();
      close();
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<!-- <svelte:head>
  <title>{printer.id ? 'Edit Printer' : 'Add New Printer'} - {window.app_title}</title>
</svelte:head> -->

<div class="relative z-40 -m-6 flex-1 focus:outline-hidden">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-6 py-4">
    <h1 class="text-lg leading-6 font-medium sm:truncate">{printer.id ? 'Edit Printer' : 'Add New Printer'}</h1>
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
          <p class="mt-1 text-sm">{$_('Please fill the form to add new printer.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input type="text" bind:value={printer.name} name="name" id="name" class="input" />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="type" class="label"> {$_('Type')} </label>
              <div class="mt-1">
                <Select id="type" placeholder="" suggestions={types} bind:value={printer.type} />
              </div>
              <FormError errors={form_errors} key="type" />
            </div>
            {#if printer.type == 'Network'}
              <div class="sm:col-span-3" transition:fly|global={{ duration: 100, y: 25 }}>
                <label for="ip_address" class="label"> {$_('Printer IP Address')} </label>
                <div class="mt-1">
                  <input type="text" bind:value={printer.ip_address} name="ip_address" id="ip_address" class="input" />
                </div>
                <FormError errors={form_errors} key="ip_address" />
              </div>
            {/if}
            {#if printer.type == 'Network'}
              <div class="sm:col-span-3" transition:fly|global={{ duration: 100, y: 25 }}>
                <label for="port" class="label"> {$_('Printer Port')} </label>
                <div class="mt-1">
                  <input type="text" bind:value={printer.port} name="port" id="port" class="input" />
                </div>
                <FormError errors={form_errors} key="port" />
              </div>
            {/if}

            {#if printer.type == 'Shared'}
              <div class="col-span-full">
                <label for="shared_path" class="label"> {$_('Shared Printer Path')} </label>
                <div class="mt-1">
                  <input type="text" bind:value={printer.shared_path} name="shared_path" id="shared_path" class="input" />
                </div>
                <FormError errors={form_errors} key="shared_path" />
              </div>
            {/if}

            {#if printer.type == 'File'}
              <div class="col-span-full">
                <label for="file_path" class="label"> {$_('Save Prints To Folder')} </label>
                <div class="mt-1 flex gap-3">
                  <input
                    type="text"
                    bind:value={printer.file_path}
                    name="file_path"
                    id="file_path"
                    class="input"
                    placeholder={$_('Leave empty to use the app data Prints folder')}
                  />
                  <button type="button" class="btn-secondary whitespace-nowrap" on:click={chooseFolder}> {$_('Browse')} </button>
                </div>
                <FormError errors={form_errors} key="file_path" />
              </div>
            {/if}

            <div class="sm:col-span-3">
              <label for="chars_per_line" class="label"> {$_('Line Length (Max. chars per line)')} </label>
              <div class="mt-1">
                <input type="text" bind:value={printer.chars_per_line} name="chars_per_line" id="chars_per_line" class="input" />
              </div>
              <FormError errors={form_errors} key="chars_per_line" />
            </div>

            <div class="sm:col-span-3">
              <label for="codepage" class="label"> {$_('CodePage')} </label>
              <div class="mt-1">
                <input type="text" bind:value={printer.codepage} name="codepage" id="codepage" class="input" />
              </div>
              <FormError errors={form_errors} key="codepage" />
            </div>

            <div class="sm:col-span-3">
              <label for="encoding" class="label"> {$_('Encoding')} </label>
              <div class="mt-1">
                <Select id="encoding" placeholder="" suggestions={encodings} bind:value={printer.encoding} />
              </div>
              <FormError errors={form_errors} key="encoding" />
            </div>

            <div class="sm:col-span-6">
              <div class="relative flex items-start pb-2">
                <div class="flex h-5 items-center">
                  <input type="checkbox" bind:checked={printer.order} id="order" name="order" class="checkbox" />
                </div>
                <div class="text-sm ltr:ml-3 rtl:mr-3">
                  <label for="order" class="text-dark-700 dark:text-dark-300 font-medium">
                    {$_('Set as order printer')}
                  </label>
                </div>
              </div>
              <div class="relative flex items-start pb-2">
                <div class="flex h-5 items-center">
                  <input type="checkbox" bind:checked={printer.receipt} id="receipt" name="receipt" class="checkbox" />
                </div>
                <div class="text-sm ltr:ml-3 rtl:mr-3">
                  <label for="receipt" class="text-dark-700 dark:text-dark-300 font-medium">
                    {$_('Set as receipt printer')}
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="-mx-6 px-6 py-4">
        <div class="flex justify-end">
          <button type="button" class="btn-secondary" on:click={close}> {$_('Cancel')} </button>
          <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
        </div>
      </div>
    </form>
  </div>
</div>
