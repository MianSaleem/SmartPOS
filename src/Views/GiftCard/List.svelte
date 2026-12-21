<script lang="ts">
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { location, querystring, push, replace } from '@helpers/router';

import { _ } from '@app/i18n';
import Form from './Form.svelte';
import CopyText from './CopyText.svelte';
import Modal from '@shared/Modal.svelte';
import { _page } from '@stores/AppState';
import { AppUser } from '@stores/AppUser';
import { GiftCard } from '@models/GiftCard';
import Actions from '@shared/Actions.svelte';
import Loading from '@shared/Loading.svelte';
import { _gift_card } from '@stores/GiftCard';
import { _app_settings } from '@stores/AppData';
import Pagination from '@shared/Pagination.svelte';
import ListSearch from '@shared/ListSearch.svelte';
import { notifications } from '@stores/Notifications';
import { format_number, format_date } from '@helpers/helpers';

let page = 1;
let search = '';
let loading = true;
let showModal = false;
let previous_page = '';
let gift_card: GiftCard = new GiftCard();
let data = { total_rows: 0, offset: 0, rows: [] };

$: if ($querystring) {
  let parsed = parse($querystring);
  page = parsed && parsed.page ? Number(parsed.page) : 1;
  if (parsed.add && $location.includes('gift_cards')) {
    showModal = true;
    previous_page = $_page.previous;
  }
}

onMount(() => {
  getGiftCards();
});

function changePage(p) {
  page = Number(p.detail);
  getGiftCards();
}

function editGiftCard(s) {
  gift_card = s;
  showModal = true;
}

function closeModal() {
  gift_card = new GiftCard();
  showModal = false;
  // replace('/gift_cards');
  if (previous_page) {
    console.log(previous_page);
    push(previous_page);
  } else {
    setTimeout(() => {
      replace('/gift_cards');
    }, 200);
  }
}

async function deleteGiftCard(gift_card) {
  if ($AppUser.admin) {
    const res = await _gift_card.$delete(gift_card);
    if (res.deleted) {
      getGiftCards();
      notifications.success($_('Success!'), $_('GiftCard has been deleted.'));
    } else {
      console.log(res);
      notifications.error($_('Error!'), res);
    }
  } else {
    notifications.error($_('Error!'), $_('You do not have permissions to delete.'));
  }
}

function formatCardNumber(value) {
  const regex = /^(\d{0,4})(\d{0,4})(\d{0,4})(\d{0,4})$/g;
  const onlyNumbers = value.replace(/[^\d]/g, '');

  return onlyNumbers.replace(regex, (regex, $1, $2, $3, $4) =>
    [$1, $2, $3, $4]
      .filter(g => !!g)
      .map(g => '<span class="mr-1">' + g + '</span>')
      .join(' ')
  );
}

function onSearch() {
  page = 1;
  getGiftCards();
}

async function getGiftCards() {
  loading = true;
  data = await _gift_card.$list(page, search);
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Gift Cards')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1">
      <h1 class="text-lg leading-6 font-medium sm:truncate">{$_('Gift Cards')}</h1>
    </div>
    <div class="w-36 shrink-0 sm:w-48 lg:w-64 print:hidden print:dark:hidden">
      <ListSearch bind:value={search} on:search={onSearch} />
    </div>
    <div class="flex ltr:ml-4 rtl:mr-4 print:hidden print:dark:hidden">
      <button
        type="button"
        on:click={() => print()}
        class="text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md px-2 py-1 focus:ring-2 focus:ring-offset-0 focus:outline-hidden"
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
      <button on:click={() => (showModal = true)} type="button" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
        {$_('Create')}
      </button>
    </div>
  </div>

  <div id="listings" class="flex-1 overflow-x-auto">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="border-dark-200 dark:border-dark-700 inline-block min-w-full border-b align-middle">
        <table class="min-w-full">
          <thead class="relative z-20">
            <tr class="">
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-56 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Number')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-36 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Amount')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-36 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Balance')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Customer')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-36 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Expiry Date')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-16 border-b py-3 pr-6 text-xs font-medium tracking-wider uppercase ltr:text-right rtl:text-left print:dark:bg-white"
              ></th>
            </tr>
          </thead>
          <tbody class="dark:bg-dark-800 divide-dark-100 dark:divide-dark-700 divide-y bg-white print:dark:bg-white">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr>
                  <td class="max-w-xs px-6 py-3 text-sm whitespace-nowrap">
                    <!-- <svelte:component this="{CopyText}"> -->
                    <CopyText text={row.number}>
                      {@html row?.number ? formatCardNumber(row.number) : ''}
                    </CopyText>
                    <!-- </svelte:component> -->
                  </td>
                  <td class="px-6 py-3 text-right text-sm whitespace-nowrap">
                    {format_number(row.amount || 0)}
                  </td>
                  <td class="px-6 py-3 text-right text-sm whitespace-nowrap">
                    {format_number(row.balance || 0)}
                  </td>
                  <td class="px-6 py-3 text-sm whitespace-nowrap">
                    {row?.cusotmer_id || ''}
                  </td>
                  <td class="px-6 py-3 text-sm whitespace-nowrap">
                    {format_date(row.expiry_date)}
                  </td>
                  <td class="w-16 ltr:pr-6 rtl:pl-6 print:hidden print:dark:hidden">
                    <Actions data={row} editData={editGiftCard} deleteData={deleteGiftCard} />
                    <!-- <div class="flex items-center">
                      <button
                        type="button"
                        on:click="{() => editGiftCard(row)}"
                        class="rounded-l px-2 py-1 text-yellow-600 bg-yellow-100 hover:bg-yellow-200 focus:z-10">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z"></path>
                          <path
                            fill-rule="evenodd"
                            d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
                            clip-rule="evenodd"></path>
                        </svg>
                      </button>
                      <Confirm confirmText="Yes, delete" cancelText="No" let:confirm="{confirmThis}">
                        <button
                          type="button"
                          on:click="{() => confirmThis(deleteGiftCard, row)}"
                          class="rounded-r px-2 py-1 text-error-600 bg-error-100 hover:bg-error-200 focus:z-10">
                          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path
                              fill-rule="evenodd"
                              d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                              clip-rule="evenodd"></path>
                          </svg>
                        </button>
                        <span slot="title">
                          {$_('Delete gift card?')}
                        </span>
                        <span slot="description">
                          {$_('You will not be able to revert this!')}
                          <br />{$_('Are you sure to delete the record?')}
                        </span>
                      </Confirm>
                    </div> -->
                  </td>
                </tr>
              {/each}
            {:else}
              <tr>
                <td colspan="100" class="px-6 py-3 text-sm whitespace-nowrap">
                  {$_('No data to display')}
                </td>
              </tr>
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
    <Form gift_card={gift_card} on:done={() => getGiftCards()} on:close={() => closeModal()} />
  </Modal>
{/if}
