<script lang="ts">
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { location, pop, querystring, push, replace } from '@helpers/router';

import { _ } from '@app/i18n';
import Card from './Card.svelte';
import Form from './Form.svelte';
import { User } from '@models/User';
import { _user } from '@stores/User';
import Modal from '@shared/Modal.svelte';
import { _page } from '@stores/AppState';
import { AppUser } from '@stores/AppUser';
import Boolean from '@shared/Boolean.svelte';
import Actions from '@shared/Actions.svelte';
import Loading from '@shared/Loading.svelte';
import Pagination from '@shared/Pagination.svelte';
import { notifications } from '@stores/Notifications';

let page = 1;
let loading = true;
let showCard = false;
let showModal = false;
let previous_page = '';
let user: User = new User();
let data = { total_rows: 0, offset: 0, rows: [] };

$: {
  if (showCard || showModal) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
  if ($querystring) {
    let parsed = parse($querystring);
    page = parsed && parsed.page ? Number(parsed.page) : 1;
    if (parsed.add && $location.includes('users')) {
      showModal = true;
      previous_page = $_page.previous;
    }
  }
}

onMount(() => {
  if (!$AppUser.admin) {
    pop();
  }
  getUsers();
});

function changePage(p) {
  page = Number(p.detail);
  getUsers();
}

function editUser(s) {
  // Edit a copy, and leave the password box empty: the row holds the stored hash, and an empty
  // password means "keep the current one" when saving.
  user = new User({ ...s, password: undefined });
  showModal = true;
}

function showCardModal(s) {
  user = s;
  showCard = true;
}

function closeModal() {
  user = new User();
  showModal = false;
  // replace('/users');
  if (previous_page) {
    console.log(previous_page);
    push(previous_page);
  } else {
    setTimeout(() => {
      replace('/users');
    }, 200);
  }
}

async function deleteUser(user) {
  if ($AppUser.admin) {
    const res = await _user.$delete(user);
    if (res.deleted) {
      getUsers();
      notifications.success($_('Success!'), $_('User has been deleted.'));
    } else {
      console.log(res);
      notifications.error($_('Error!'), res);
    }
  } else {
    notifications.error($_('Error!'), $_('You do not have permissions to delete.'));
  }
}

async function getUsers() {
  // const data = await _user.$list();
  // users = data.users.map(u => ({ ...u, password: null, confirm: null }));
  loading = true;
  data = await _user.$list(page);
  data.rows = data.rows.map(r => ({ ...r, password: null }));
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Users')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Users')}</h1>
    </div>
    <div class="flex ltr:ml-4 rtl:mr-4 print:hidden print:dark:hidden">
      <button
        type="button"
        on:click={() => print()}
        class="rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500 px-2 py-1"
      >
        <span class="sr-only">{$_('Print')}</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
            clip-rule="evenodd"
          ></path>
        </svg>
      </button>
      <button on:click={() => (showModal = true)} type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
        {$_('Create')}
      </button>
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
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Name')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Username')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider w-16"
              >
                {$_('Active')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider w-16"
              >
                {$_('Admin')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider w-16"
              >
                {$_('Manager')}
              </th>
              <th
                class="pr-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium uppercase tracking-wider w-16"
              ></th>
            </tr>
          </thead>
          <tbody class="bg-white dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-100 dark:divide-dark-700">
            {#if data.rows && data.rows.length}
              {#each data.rows as user}
                <tr>
                  <td class="px-6 py-3 whitespace-nowrap text-sm">{user.name || ''}</td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm">{user.username || ''}</td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm text-center w-16">
                    <Boolean value={!!user.active} />
                  </td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm text-center w-16">
                    <Boolean value={!!user.admin} />
                  </td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm text-center w-16">
                    <Boolean value={!!user.manager} />
                  </td>
                  <td class="ltr:pr-6 rtl:pl-6 w-16 print:hidden print:dark:hidden">
                    <Actions
                      data={user}
                      showData={user.username == '_admin' ? null : showCardModal}
                      editData={user.username == '_admin' ? null : editUser}
                      deleteData={user.username == '_admin' ? null : deleteUser}
                    />
                  </td>
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
  <Pagination total={data.total_rows} page={page} on:change={changePage} />
</div>

{#if showModal}
  <Modal on:close={() => (showModal = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <Form user={user} on:done={() => getUsers()} on:close={() => closeModal()} />
  </Modal>
{/if}

{#if showCard}
  <Modal on:close={() => (showCard = false)} closeable={false} maxWidth="w-full max-w-sm">
    <Card user={user} on:close={() => (showCard = false)} />
  </Modal>
{/if}
