<script lang="ts">
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { link, location, push, querystring, replace } from '@helpers/router';

import { _ } from '@app/i18n';
import Form from './Form.svelte';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { Category } from '@models/Category';
import Actions from '@shared/Actions.svelte';
import Loading from '@shared/Loading.svelte';
import { _category } from '@stores/Category';
import { _page, _state } from '@stores/AppState';
import Pagination from '@shared/Pagination.svelte';
import { notifications } from '@stores/Notifications';

let page = 1;
let loading = true;
let showModal = false;
let previous_page = '';
let category: Category = new Category();
let data = { total_rows: 0, offset: 0, rows: [] };

$: {
  if (showModal) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
  if ($querystring) {
    let parsed = parse($querystring);
    page = parsed && parsed.page ? Number(parsed.page) : 1;
    if (parsed.add && $location.includes('categories')) {
      showModal = true;
      previous_page = $_page.previous;
    }
  }
}

onMount(() => {
  getCategories();
});

function changePage(p) {
  page = Number(p.detail);
  getCategories();
}

function editCategory(s) {
  category = s;
  showModal = true;
}

function closeModal() {
  category = new Category();
  showModal = false;
  if (previous_page) {
    console.log(previous_page);
    push(previous_page);
  } else {
    setTimeout(() => {
      replace('/categories');
    }, 200);
  }
}


async function deleteCategory(category) {
  if ($AppUser.admin) {
    const res = await _category.$delete(category);
    if (res.deleted) {
      getCategories();
      notifications.success($_('Success!'), $_('Category has been deleted.'));
    } else {
      console.log(res);
      notifications.error($_('Error!'), res);
    }
  } else {
    notifications.error($_('Error!'), $_('You do not have permissions to delete.'));
  }
}

async function getCategories() {
  loading = true;
  data = await _category.$list(page);
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Categories')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global="{{ duration: 200, y: 25, delay: 100 }}" out:fly|global="{{ duration: 100, y: 25 }}" class="page" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Categories')}</h1>
    </div>
    <div class="flex ltr:ml-4 rtl:mr-4 print:hidden print:dark:hidden">
      <button
        type="button"
        on:click="{() => print()}"
        class="rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500 p-2">
        <span class="sr-only">{$_('Print')}</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
            clip-rule="evenodd"></path>
        </svg>
      </button>
      {#if $AppUser.admin || $AppUser.manager}
        {#if $_state.db_mode == 'local'}
          <a use:link href="/categories/import" class="order-0 btn-secondary sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Import')} </a>
        {/if}
        <button on:click="{() => (showModal = true)}" type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
          {$_('Create')}
        </button>
      {/if}
    </div>
  </div>

  <div id="listings" class="flex-1 overflow-x-auto">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="align-middle inline-block min-w-full border-b border-dark-200 dark:border-dark-700">
        <table class="min-w-full">
          <thead class="relative z-20">
            <tr class="">
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider">
                {$_('Name')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider">
                {$_('Subcategories')}
              </th>
              <th
                class="pr-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium uppercase tracking-wider w-16 print:hidden print:dark:hidden"
              ></th>
            </tr>
          </thead>
          <tbody class="bg-white dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-100 dark:divide-dark-700">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr>
                  <td class="px-6 py-3 max-w-xs whitespace-nowrap text-sm">
                    {row.name || ''}
                    {row.code ? ' (' + row.code + ')' : ''}
                  </td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm">
                    <div class="flex items-center gap-4">
                      {#if row?.subcategories && row.subcategories.length}
                        {#each row.subcategories as subcategory}
                          {#if subcategory.name}
                            <span class="px-2 py-1 border border-dark-200 dark:border-dark-700 rounded-md">
                              {subcategory.name}
                              {subcategory.code ? ' (' + subcategory.code + ')' : ''}
                            </span>
                          {/if}
                        {/each}
                      {/if}
                    </div>
                  </td>
                  <td class="ltr:pr-6 rtl:pl-6 w-16 print:hidden print:dark:hidden">
                    <Actions data="{row}" editData="{editCategory}" deleteData="{deleteCategory}" />
                  </td>
                </tr>
              {/each}
            {:else}
              <tr>
                <td colspan="100" class="px-6 py-3 whitespace-nowrap text-sm">
                  {$_('No data to display')}
                </td>
              </tr>
            {/if}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
  <Pagination total="{data.total_rows}" page="{page}" on:change="{changePage}" />
</div>

{#if showModal}
  <Modal on:close="{() => (showModal = false)}" maxWidth="max-w-2xl" closeable="{false}" backdrop="{false}">
    <Form category="{category}" on:done="{() => getCategories()}" on:close="{() => closeModal()}" />
  </Modal>
{/if}
