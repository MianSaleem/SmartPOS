<script lang="ts">
// Tauri
// import { invoke } from '@tauri-apps/api/tauri';
// import { dataDir, join } from '@tauri-apps/api/path';
// import { writeBinaryFile } from '@tauri-apps/api/fs';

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
import { generateReference } from '@helpers/helpers';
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
  newOrder.reference = await generateReference('sales');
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
  out:fly|global={{ duration: 100, y: 25 }}
  in:fly|global={{ duration: 200, y: 25, delay: 100 }}
  class="page sm:-mb-12 sm:overflow-hidden print:hidden"
>
  {#if loading}
    <Loading height="h-96" />
  {:else}
    <div class="h-page lg:overflow-hidden">
      <div class="sm:h-page lg:flex lg:overflow-hidden">
        <div class="sm:h-page block flex-1 sm:flex sm:overflow-hidden print:hidden">
          <div
            class="dark:bg-dark-800 sm:h-page block h-auto w-full bg-white sm:w-48 sm:overflow-x-hidden sm:overflow-y-auto xl:w-56 print:hidden print:dark:bg-white"
          >
            <div class="grid w-full grid-cols-2 gap-2 py-2 pl-2 sm:w-48 sm:grid-cols-1 xl:w-56 ltr:pr-4 rtl:pl-4">
              {#each categories as c}
                <button
                  type="button"
                  on:click={() => changeCategory(c)}
                  class="group block w-full truncate rounded-md px-3 py-2 text-sm font-medium ltr:text-left rtl:text-right {category?.id ==
                  c.id
                    ? 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100'
                    : 'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700'}"
                >
                  {c.name}
                </button>
                {#if category?.subcategories && category.subcategories.length && c.id == category.id}
                  <div
                    transition:fly|global={{ duration: 100, y: -25 }}
                    class="dark:border-dark-700 -mt-1 overflow-hidden rounded-md border"
                  >
                    {#each category.subcategories as sc}
                      <button
                        type="button"
                        on:click={() => changeSubcategory(sc)}
                        class="group block w-full truncate px-3 py-2 text-sm font-medium ltr:text-left rtl:text-right {subcategory?.name ==
                        sc.name
                          ? 'bg-dark-100 text-dark-900 dark:bg-dark-900 dark:text-dark-100'
                          : 'text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-50 dark:hover:bg-dark-700'}"
                      >
                        {sc.name}
                      </button>
                    {/each}
                  </div>
                {/if}
              {/each}
            </div>
          </div>
          <div class="dark:bg-dark-800 sm:h-page relative block flex-1 bg-white sm:overflow-y-auto print:hidden print:dark:bg-white">
            <div
              class="grid w-full grid-cols-2 content-start gap-2 p-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
            >
              {#if cloading}
                <Loading height="h-96 col-span-full" />
              {:else}
                {#each products as product, index}
                  {#if $_app_settings.pos_item_grid == 'Photo'}
                    <button
                      type="button"
                      on:click={() => addToOrder(product)}
                      class="dark:border-dark-700 text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-700 flex h-32 items-center justify-center truncate overflow-hidden rounded-md border p-2 focus-within:p-0"
                    >
                      {#if product.photo}
                        <img
                          alt={product.name}
                          src={URL.createObjectURL(product.photo)}
                          class="max-h-full max-w-full transform rounded-md object-cover transition-all hover:scale-125"
                        />
                      {:else}
                        {product.name}
                      {/if}
                    </button>
                  {:else if $_app_settings.pos_item_grid == 'Name'}
                    <button
                      type="button"
                      on:click={() => addToOrder(product)}
                      class="dark:border-dark-700 text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-700 flex h-16 w-full items-start justify-center truncate overflow-hidden rounded-md border p-2 text-center whitespace-normal"
                    >
                      <span class="my-auto">
                        {product.name}
                      </span>
                    </button>
                  {:else}
                    <button
                      type="button"
                      on:click={() => addToOrder(product)}
                      class="group dark:border-dark-700 text-dark-700 dark:text-dark-300 hover:text-dark-900 dark:hover:text-dark-100 hover:bg-dark-100 dark:hover:bg-dark-700 flex h-40 flex-col truncate overflow-hidden rounded-md border p-2 transition-all"
                    >
                      {#if product.photo}
                        <img
                          alt={product.name}
                          src={URL.createObjectURL(product.photo)}
                          class="h-24 w-full origin-bottom transform rounded-md object-cover transition-all group-hover:scale-125"
                        />
                      {/if}
                      <div
                        class="flex h-16 w-full flex-1 items-center justify-center overflow-hidden py-1 text-center leading-tight whitespace-normal transition-all"
                      >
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
            on:click_outside={closeOrder}
            transition:fly|global={{ duration: 200, x: 200, opacity: 0 }}
            class="dark:bg-dark-900 h-page dark:border-dark-700 fixed bottom-0 z-40 block w-96 bg-white ltr:right-0 ltr:border-l rtl:left-0 rtl:border-r print:hidden"
          >
            <Order sale={order} on:deleted={deleteOrder} on:print={print} />
          </div>
        {:else}
          <div
            class="dark:bg-dark-900 h-page dark:border-dark-700 relative hidden w-96 bg-white lg:block ltr:border-l rtl:border-r print:lg:hidden"
          >
            <Order sale={order} on:deleted={deleteOrder} on:print={print} />
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

{#if open}
  <Modal on:close={() => closeNewOrderModal()} maxWidth="max-w-sm">
    <div class="-m-6 p-6">
      <h3 class="-mt-2 text-lg leading-6 font-bold">{$_('Open New Order')}</h3>
      <div class="mt-2 max-w-xl text-sm">
        <p>{$_('Please type reference to open new order.')}</p>
      </div>
      {#if reference_error}
        <div transition:fly|global={{ duration: 200, y: 20, opacity: 0 }} class="bg-error-100 dark:bg-error-700 mt-4 rounded-md px-4 py-3">
          <h3 class="text-error-800 dark:text-error-100 text-sm font-medium">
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
            bind:value={reference}
            placeholder={$_('Order/Table Number')}
            on:keydown={e => (e.key === 'Enter' ? openNewOrder() : '')}
          />
        </div>
        <button
          type="button"
          on:click={() => openNewOrder()}
          class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-500 mt-3 inline-flex w-full items-center justify-center rounded-md border border-transparent px-4 py-2 font-medium text-white shadow-xs focus:ring-2 focus:ring-offset-2 focus:outline-hidden sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
        >
          {$_('Open')}
        </button>
      </div>
    </div>
  </Modal>
{/if}

{#if printModal}
  {#if printType == 'Receipt' && $_app_settings.default_receipt == 'a4'}
    <Modal on:close={() => (printModal = false)} closeable={false} maxWidth="max-w-3xl">
      <ShowSale sale={sale} on:close={() => (printModal = false)} />
    </Modal>
  {:else}
    <Modal on:close={() => (printModal = false)} closeable={false} maxWidth="max-w-sm">
      <Receipt
        type={printType}
        print_order={printType == 'Receipt' ? sale : { ...order, customer: order_customer, user: order_user }}
        on:close={() => (printModal = false)}
      />
    </Modal>
  {/if}
{/if}

{#if showRegisterModal}
  <OpenRegister on:opened={onRegisterOpened} on:close={() => push('/')} />
{/if}
