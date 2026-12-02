<script lang="ts">
// Tauri
// import { invoke } from '@tauri-apps/api/tauri';
// import { dataDir, join } from '@tauri-apps/api/path';
// import { writeBinaryFile } from '@tauri-apps/api/fs';

import { ulid } from 'ulid';
import { Invoice } from '@axenda/zatca';
import { fly } from 'svelte/transition';
import { location, push } from '@helpers/router';
import { afterUpdate, onDestroy, onMount, tick } from 'svelte';

import { _ } from '@app/i18n';
import Order from './Order.svelte';
import { Sale } from '@models/Sale';
import { _sale } from '@stores/Sale';
import { _order } from '@stores/Order';
import Receipt from './Receipt.svelte';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import QRcode from '@shared/Qrcode.svelte';
import { _category } from '@stores/Category';
import Loading from '@shared/Loading.svelte';
import { _customer, _user } from '@app/Stores';
import { _product } from '@app/Stores/Product';
import ShowSale from '@views/Sale/Show.svelte';
import { _app_settings } from '@app/Stores/AppData';
import { clickOutside } from '@helpers/clickOutside';
import { notifications } from '@stores/Notifications';
import { _register, _open_register } from '@stores/Register';
import OpenRegister from '@views/Register/OpenRegister.svelte';
import { _state, _app_printers, _last_sale, _cash_drawer } from '@stores/AppState';
import { _order_event, _order_data, _order_open_event, _order_change_event } from '@stores/OrderData';

let orders = [];
let sale = null;
let open = false;
let products = [];
let loading = true;
let cloading = true;
let category = null;
let categories = [];
let qrcode_text = '';
let reference = null;
let order_user = null;
let subcategory = null;
let order = new Sale();
let printModal = false;
export const params = {};
let printType = 'Order';
let order_customer = null;
let reference_error = null;
let showRegisterModal = false;

const openEvent = _order_open_event.subscribe(event => {
  if (event) {
    openNewOrderModal();
  }
});
const changeEvent = _order_change_event.subscribe(event => {
  if (event) {
    changeOrder(event);
  }
});
const saleEvent = _last_sale.subscribe(async event => {
  if (event) {
    printType = 'Receipt';
    sale = await _sale.$get($_last_sale);
    _cash_drawer.set(true);
    printModal = true;
  }
});
onDestroy(() => {
  _last_sale.set(null);
  saleEvent();
  openEvent();
  changeEvent();
});

onMount(async () => {
  // Check for open register first
  const openRegister = await _register.$getOpen();
  if (!openRegister) {
    showRegisterModal = true;
    loading = false;
    return;
  }

  categories = await _category.$all();
  category = await _category.$get($_app_settings.default_category);
  products = await _category.$products(category);

  orders = await _order.$all($AppUser);
  _order_data.update(data => ({ ...data, orders }));
  if (orders.length < 1) {
    openOrder('');
  } else {
    order = orders.find(o => o.order_id == $_order_data.oId);
    if (!order) {
      order = orders[0];
    }
    // customer = customers.find(c => c.id == order.customer);
    // order = { ...order, id: null, rev: null, order_id: order.id };
    _order_data.update(data => ({ ...data, oId: order.order_id }));
  }

  loading = false;
  cloading = false;
});

afterUpdate(() => {
  if ($location.includes('pos')) {
    _order_data.update(data => ({
      ...data,
      showSearch: true,
      miniSidebar: true,
    }));
  } else {
    _order_data.update(data => ({
      ...data,
      showOrder: false,
      showSearch: false,
      miniSidebar: false,
    }));
  }
});

// onDestroy(() => {
//   _order_data.update(data => ({ ...data, showOrder: false, showSearch: false, miniSidebar: false }));
// });

async function print(e) {
  // getQRCode();
  printType = e.detail.type;
  if (printType == 'Receipt') {
    printType = 'Receipt';
    sale = await _sale.$get($_last_sale);
    printModal = true;
  }
  try {
    order_user = await _user.$get(order.user);
    order_customer = await _customer.$get(order.customer);
  } catch (error) {
    console.error(error);
  }

  printModal = true;
}

async function openNewOrder() {
  if (reference) {
    openOrder(reference);
  } else {
    reference_error = $_('Reference is required');
  }
}

async function openOrder(reference) {
  let newOrder = new Sale();
  newOrder.reference = ulid();
  newOrder.customer = $_app_settings.default_customer;
  newOrder.user = $AppUser.id;
  newOrder.order_ref = reference || 'A' + (Math.random() * (999 - 99) + 99 + '').split('.')[0];
  let o = await _order.$save(newOrder);
  if (o.id) {
    // o = await _order.$get(o.id);
    newOrder.id = o.id;
    newOrder.rev = o.rev;
    newOrder.order_id = o.id;
    let saved = await _order.$save(newOrder);
    order = newOrder;
    orders.push(order);
    _order_data.update(data => ({ ...data, oId: order.id, orders }));
    closeNewOrderModal();
    return order;
  }
  notifications.error($_('Error!'), $_('Unable to open order.'), 2000);
}

async function openNewOrderModal() {
  open = true;
  _order_open_event.update(() => false);
  await tick();
  let input = document.getElementById('newOrderInput');
  if (input) {
    document.getElementById('newOrderInput').focus();
  }
}

function closeNewOrderModal() {
  open = false;
  reference = null;
  reference_error = null;
  _order_open_event.update(() => false);
}

async function changeOrder(id) {
  let o = orders.find(o => o.id == id);
  if (o) {
    order = o;
    _order_data.update(data => ({ ...data, oId: order.order_id }));
    notifications.success($_('Success!'), $_('Order has been changed.'), 1000);
  }
}

async function deleteOrder(event) {
  let o = await _order.$get(event.detail.id);
  let res = await _order.$delete(o);
  if (res && res.deleted) {
    orders = orders.filter(o => o.order_id != event.detail.id);
    // console.log(event.detail.id, orders);

    let number = (Math.random() * (999 - 99) + 99 + '').split('.')[0];
    order = orders.length ? orders[0] : await openOrder('A' + number);
    await tick();
    _order_data.update(data => ({ ...data, orders, oId: order.order_id }));
    // if (!order.customer) {
    //   // customer = customers.find(c => c.id == order.customer);
    //   // } else {
    //   // customer = customers.find(c => c.id == $_app_settings.default_customer);
    //   order.customer = $_app_settings.default_customer;
    //   order.user = $AppUser.id;
    //   let o = await _order.$save(order);
    //   order.order_id = o.id;
    // }
    if (event.detail.notify) {
      notifications.success($_('Success!'), $_('Order has been deleted.'));
    }
  }
}

async function addToOrder(p) {
  let product = await _product.$get(p.id);
  let event = { detail: { ...product } };
  _order_event.update(() => event);
}

function closeOrder() {
  if ($_order_data?.showOrder) {
    _order_data.update(data => ({ ...data, showOrder: false }));
  }
}

async function changeCategory(s) {
  cloading = true;
  category = { ...s };
  products = await _category.$products(category);
  cloading = false;
}

async function changeSubcategory(s) {
  cloading = true;
  subcategory = { ...s };
  products = await _category.$products(category, subcategory);
  cloading = false;
}

let keys = '';
function handleKeydown(event) {
  if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
    if (event.keyCode == 13) {
      keys = '';
    } else if (event.key.length == 1) {
      keys = keys + event.key;
    }
  }
}

async function onRegisterOpened() {
  showRegisterModal = false;
  loading = true;

  await push('/pos');

  categories = await _category.$all();
  category = await _category.$get($_app_settings.default_category);
  products = await _category.$products(category);

  orders = await _order.$all($AppUser);
  _order_data.update(data => ({ ...data, orders }));
  if (orders.length < 1) {
    openOrder('');
  } else {
    order = orders.find(o => o.order_id == $_order_data.oId);
    if (!order) {
      order = orders[0];
    }
    _order_data.update(data => ({ ...data, oId: order.order_id }));
  }

  loading = false;
  cloading = false;
}
</script>

<svelte:head>
  <title>{$_('Point of Sale')} - {window.app_title}</title>
</svelte:head>

<!-- <svelte:window on:keydown="{handleKeydown}" /> -->

<div
  id="page"
  out:fly|global="{{ duration: 100, y: 25 }}"
  in:fly|global="{{ duration: 200, y: 25, delay: 100 }}"
  class="print:hidden page sm:-mb-12 sm:overflow-hidden">
  {#if loading}
    <Loading height="h-96" />
  {:else}
    <div class="h-page lg:overflow-hidden">
      <div class="lg:flex sm:h-page lg:overflow-hidden">
        <div class="print:hidden block sm:flex flex-1 sm:h-page sm:overflow-hidden">
          <div
            class="print:hidden block bg-white dark:bg-dark-800 print:dark:bg-white w-full sm:w-48 xl:w-56 h-auto sm:h-page sm:overflow-y-auto sm:overflow-x-hidden">
            <div class="pl-2 py-2 ltr:pr-4 rtl:pl-4 w-full sm:w-48 xl:w-56 grid gap-2 grid-cols-2 sm:grid-cols-1">
              {#each categories as c}
                <button
                  type="button"
                  on:click="{() => changeCategory(c)}"
                  class="group block w-full truncate ltr:text-left rtl:text-right px-3 py-2 text-sm font-medium rounded-md {category?.id ==
                  c.id
                    ? 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100'
                    : 'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700'}">
                  {c.name}
                </button>
                {#if category?.subcategories && category.subcategories.length && c.id == category.id}
                  <div
                    transition:fly|global="{{ duration: 100, y: -25 }}"
                    class="-mt-1 overflow-hidden border dark:border-dark-700 rounded-md">
                    {#each category.subcategories as sc}
                      <button
                        type="button"
                        on:click="{() => changeSubcategory(sc)}"
                        class="group block w-full truncate ltr:text-left rtl:text-right px-3 py-2 text-sm font-medium {subcategory?.name ==
                        sc.name
                          ? 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100'
                          : 'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700'}">
                        {sc.name}
                      </button>
                    {/each}
                  </div>
                {/if}
              {/each}
            </div>
          </div>
          <div class="print:hidden block flex-1 bg-white dark:bg-dark-800 print:dark:bg-white sm:h-page relative sm:overflow-y-auto">
            <div
              class="p-3 w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2 content-start">
              {#if cloading}
                <Loading height="h-96 col-span-full" />
              {:else}
                {#each products as product, index}
                  {#if $_app_settings.pos_item_grid == 'Photo'}
                    <button
                      type="button"
                      on:click="{() => addToOrder(product)}"
                      class="p-2 border dark:border-dark-700 rounded-md truncate text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-700 flex h-32 items-center justify-center overflow-hidden focus-within:p-0">
                      {#if product.photo}
                        <img
                          alt="{product.name}"
                          src="{URL.createObjectURL(product.photo)}"
                          class="rounded-md max-w-full max-h-full object-cover transform transition-all hover:scale-125" />
                      {:else}
                        {product.name}
                      {/if}
                    </button>
                  {:else if $_app_settings.pos_item_grid == 'Name'}
                    <button
                      type="button"
                      on:click="{() => addToOrder(product)}"
                      class="p-2 border dark:border-dark-700 rounded-md truncate text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-700 h-16 whitespace-normal text-center flex w-full items-start justify-center overflow-hidden">
                      <span class="my-auto">
                        {product.name}
                      </span>
                    </button>
                  {:else}
                    <button
                      type="button"
                      on:click="{() => addToOrder(product)}"
                      class="group transition-all p-2 border dark:border-dark-700 rounded-md truncate text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-700 flex flex-col h-40 overflow-hidden">
                      {#if product.photo}
                        <img
                          alt="{product.name}"
                          src="{URL.createObjectURL(product.photo)}"
                          class="rounded-md w-full h-24 object-cover transform transition-all origin-bottom group-hover:scale-125" />
                      {/if}
                      <div
                        class="transition-all flex-1 py-1 h-16 text-center flex w-full items-center justify-center overflow-hidden whitespace-normal leading-tight">
                        <span class="my-auto">
                          {product.name}
                        </span>
                      </div>
                    </button>
                  {/if}
                {/each}
              {/if}
            </div>
          </div>
        </div>

        {#if $_order_data?.showOrder}
          <div
            use:clickOutside
            on:click_outside="{closeOrder}"
            transition:fly|global="{{ duration: 200, x: 200, opacity: 0 }}"
            class="print:hidden block fixed ltr:right-0 rtl:left-0 bottom-0 z-40 bg-white dark:bg-dark-900 w-96 h-page ltr:border-l rtl:border-r dark:border-dark-700">
            <Order sale="{order}" on:deleted="{deleteOrder}" on:print="{print}" />
          </div>
        {:else}
          <div
            class="print:lg:hidden hidden lg:block relative bg-white dark:bg-dark-900 w-96 h-page ltr:border-l rtl:border-r dark:border-dark-700">
            <Order sale="{order}" on:deleted="{deleteOrder}" on:print="{print}" />
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

{#if open}
  <Modal on:close="{() => closeNewOrderModal()}" maxWidth="max-w-sm">
    <div class="p-6 -m-6">
      <h3 class="-mt-2 text-lg leading-6 font-bold">{$_('Open New Order')}</h3>
      <div class="mt-2 max-w-xl text-sm">
        <p>{$_('Please type reference to open new order.')}</p>
      </div>
      {#if reference_error}
        <div
          transition:fly|global="{{ duration: 200, y: 20, opacity: 0 }}"
          class="rounded-md bg-error-100 dark:bg-error-700 px-4 py-3 mt-4">
          <h3 class="text-sm font-medium text-error-800 dark:text-error-100">
            {reference_error}
          </h3>
        </div>
      {/if}

      <div class="mt-5 sm:flex sm:items-start">
        <div class="w-full sm:max-w-xs">
          <input
            type="text"
            class="input"
            id="newOrderInput"
            bind:value="{reference}"
            placeholder="{$_('Order/Table Number')}"
            on:keydown="{e => (e.key === 'Enter' ? openNewOrder() : '')}" />
        </div>
        <button
          type="button"
          on:click="{() => openNewOrder()}"
          class="mt-3 w-full inline-flex items-center justify-center px-4 py-2 border border-transparent shadow-xs font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
          >{$_('Open')}</button>
      </div>
    </div>
  </Modal>
{/if}

{#if printModal}
  {#if printType == 'Receipt' && $_app_settings.default_receipt == 'a4'}
    <Modal on:close="{() => (printModal = false)}" closeable="{false}" maxWidth="max-w-3xl">
      <ShowSale sale="{sale}" on:close="{() => (printModal = false)}" />
    </Modal>
  {:else}
    <Modal on:close="{() => (printModal = false)}" closeable="{false}" maxWidth="max-w-sm">
      <Receipt
        type="{printType}"
        print_order="{printType == 'Receipt' ? sale : { ...order, customer: order_customer, user: order_user }}"
        on:close="{() => (printModal = false)}" />
    </Modal>
  {/if}
{/if}

{#if showRegisterModal}
  <OpenRegister on:opened="{onRegisterOpened}" on:close="{() => push('/')}" />
{/if}
