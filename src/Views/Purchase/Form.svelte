<script lang="ts">
import { ulid } from 'ulid';
import { onMount, tick } from 'svelte';
import { fly } from 'svelte/transition';
import SveltyPicker from 'svelty-picker';
import { validate } from 'class-validator';
import { push, pop, link, replace } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import Modal from '@shared/Modal.svelte';
import { _state } from '@stores/AppState';
import { AppUser } from '@stores/AppUser';
import { _product } from '@stores/Product';
import Select from '@shared/Select.svelte';
import { Purchase } from '@models/Purchase';
import { Supplier } from '@models/Supplier';
import SupplierForm from '../Supplier/Form.svelte';
import { _supplier } from '@stores/Supplier';
import { _purchase } from '@stores/Purchase';
import Loading from '@shared/Loading.svelte';
import FormError from '@shared/FormError.svelte';
import { PurchaseItem } from '@models/PurchaseItem';
import InputNumber from '@shared/InputNumber.svelte';
import { notifications } from '@stores/Notifications';
import AutoComplete from '@shared/AutoComplete.svelte';
import { _app_settings, _settings } from '@stores/AppData';

import { _order_data } from '@app/Stores/OrderData';
import { format_number, updateProductsTrail } from '@helpers/helpers';
import { calculateOrder, onlyDiscount, syncProductQuantity } from '@helpers/Order';

let tax = null;
let taxes = [];
let units = [];
let unit = null;
let itaxes = [];
let item = null;
let suppliers = [];
let loading = true;
let selected = null;
let supplier = null;
let form_errors: {};
let showModal = false;
export let params = {};
let old_purchase = null;
let purchase = new Purchase();

$: {
  purchase = calculateOrder(purchase, taxes, suppliers, 'purchase');
}

// Suppliers can be added inline; the Supplier form itself is limited to admins/managers.
$: canAddSupplier = $AppUser.admin || $AppUser.manager;
let addSupplier = false;
let newSupplier = new Supplier();
let selectedSupplier: any = null; // forces the Select to show a supplier added from the modal

function openAddSupplier() {
  newSupplier = new Supplier();
  addSupplier = true;
}

async function supplierAdded(e: CustomEvent<any>) {
  // rel.save() only returns { id, rev }, so load the full record to show it
  const saved = e.detail?.id ? await _supplier.$get(e.detail.id) : null;
  if (!saved?.id) return;
  suppliers = [...suppliers.filter(s => s.id != saved.id), saved];
  supplier = saved;
  selectedSupplier = saved;
  purchase.supplier = saved.id;
}

onMount(async () => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
  taxes = await _tax.$all();
  suppliers = await _supplier.$all();

  if (params.id) {
    if (!$AppUser.admin && !$AppUser.manager) {
      replace('/purchases');
    }
    let s = await _purchase.$get(params.id);
    supplier = suppliers.find(c => c.id == (s.supplier?.id || s.supplier));
    old_purchase = { ...s, items: [...s.items.map(i => ({ product: i.product, quantity: i.quantity, base_quantity: i.base_quantity }))] };
    s.supplier = supplier.id;
    purchase.fromObject(s);
  }

  if (purchase.taxes) {
    tax = [...purchase.taxes];
    purchase.taxes = purchase.taxes?.map(t => t.id);
  }
  loading = false;
});

async function showItemModal(i: Object) {
  showModal = true;
  selected = { ...i };
  itaxes = taxes.filter(t => selected.taxes.includes(t.id));
  if (selected.unit) {
    unit = { ...selected.unit };
    units = unit && unit.subunits.length ? unit.subunits : [];
    delete unit.subunits;
    if (!units.find(u => u.code == unit.code)) {
      units.push(unit);
    }
    if (selected.unit_name) {
      unit = units.find(u => u.name == selected.unit_name);
    }
  } else {
    units = [];
    unit = null;
  }
}

async function hideItemModal() {
  showModal = false;
  selected = null;
}

function updateItem() {
  if (selected.quantity) {
    selected.all_taxes = taxes.filter(t => selected.taxes.includes(t.id));
    purchase.items = purchase.items.map(si => (si.id == selected.id ? selected : si));
  } else {
    purchase.items = purchase.items.filter(si => si.id != selected.id);
  }
  hideItemModal();
}

async function generateReference() {
  purchase.reference = ulid();
}

async function handleProductSelect(event: any) {
  item = null;
  form_errors = {};
  let detail = event.detail;
  let i = purchase.items.find(si => si.id == detail.id);
  if (i) {
    i.quantity = Number(i.quantity) + 1;
    purchase.items = purchase.items.map(si => (si.id == i.id ? i : si));
  } else {
    detail.all_taxes = detail.taxes && detail.taxes.length ? [...detail.taxes] : [];
    detail.taxes = detail.all_taxes.filter(t => {
      if (t.state) {
        let supplier = suppliers.find(c => c.id == purchase.supplier);
        let same = supplier && supplier.state == $_app_settings.state;
        return t.same ? same : !same;
      }
      return true;
    });
    purchase.items = [
      ...purchase.items,
      {
        ...detail,
        quantity: 1,
        available: detail.quantity,
        taxes: detail.taxes && detail.taxes.length ? detail.taxes.map(t => t.id) : [],
      },
    ];
  }
  // setTimeout(() => {
  //   item = null;
  //   document.getElementById('search').value = '';
  //   document.getElementById('search').focus();
  // }, 10);
  await tick();
  setTimeout(() => {
    document.getElementById('product-search')?.focus();
  }, 100);
}

async function searchProducts(q: string) {
  return await _product.$searchProducts(q, false);
  // let res = await _product.$searchProducts(q, false);
  // if (res.length == 1) {
  //   let event = { detail: { ...res[0] } };
  //   handleProductSelect(event);
  //   setTimeout(() => (document.getElementById('search').value = ''), 10);
  //   return [];
  // }
  // return res;
}

async function handleSubmit() {
  if (!purchase.user) {
    purchase.user = $AppUser.id;
  }
  form_errors = await validate(purchase).then(errors => {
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

  if (!purchase.reference) {
    purchase.reference = ulid();
  }

  let exists = await _purchase.$findByReference(purchase.reference, true);
  if (exists) {
    if (!purchase.id) {
      form_errors = { reference: $_('Reference is already used') };
      document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      return form_errors;
    } else {
      let vp = await _purchase.$get(purchase.id);
      if (vp.reference != purchase.reference) {
        form_errors = { reference: $_('Reference is already used') };
        document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }
  }

  if (Object.keys(form_errors).length) {
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return form_errors;
  }

  if (!$_app_settings.overselling) {
    let out_of_stock = purchase.items.filter(i => i.out_of_stock);
    if (out_of_stock.length) {
      form_errors = { items: $_('{{x}} item(s) are out of stock.', { x: out_of_stock.length }) };
      return form_errors;
    }
  }

  purchase.items = purchase.items.map(i => {
    let productId = i.id ? i.id : i.product;
    let purchaseItem = new PurchaseItem();
    purchaseItem.cost = i.cost;
    purchaseItem.product = productId;
    purchaseItem.code = i.code;
    purchaseItem.name = i.name;
    purchaseItem.cost = i.cost;
    purchaseItem.taxes = i.taxes;
    purchaseItem.all_taxes = i.all_taxes;
    purchaseItem.total = i.total;
    purchaseItem.comment = i.comment;
    purchaseItem.quantity = i.quantity;
    purchaseItem.discount = i.discount;
    purchaseItem.discount = i.discount;
    purchaseItem.tax_amount = i.tax_amount;
    purchaseItem.tax_method = i.tax_method;
    purchaseItem.discount_amount = i.discount_amount;
    purchaseItem.unit_name = i.unit_name || null;
    purchaseItem.unit = i.unit;
    return purchaseItem;
  });

  if (!Object.keys(form_errors).length) {
    let res = purchase.id ? await _purchase.$update(purchase.id, purchase) : await _purchase.$create(purchase);
    if (res.id) {
      if (old_purchase && old_purchase.status == 'Completed') {
        await syncProductQuantity(old_purchase, 'purchase', true);
        let supplierId = old_purchase.supplier?.id || old_purchase.supplier;
        // typeof old_purchase.supplier === 'string' || old_purchase.supplier instanceof String
        //   ? old_purchase.supplier
        //   : old_purchase.supplier.id;
        await _supplier.$updateBalance(supplierId, old_purchase.grand_total, true, 'purchase', old_purchase.id, 'Editing Purchase');
        await updateProductsTrail(old_purchase.items, 'withdraw', 'purchase', old_purchase.id, 'Editing Purchase');
      }
      if (purchase.status == 'Completed') {
        await syncProductQuantity(purchase, 'purchase');
        let supplierId = purchase.supplier?.id || purchase.supplier;
        await _supplier.$updateBalance(supplierId, purchase.grand_total, false, 'purchase', res.id, 'Purchase Saved');
        await updateProductsTrail(purchase.items, 'deposit', 'purchase', res.id, 'Purchase Saved');
      }
      notifications.success($_('Success!'), $_('Purchase has been saved.'));
      push('/purchases');
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<svelte:head>
  <title>{params.id ? $_('Edit Purchase') : $_('Create Purchase')} - {window.app_title}</title>
</svelte:head>

<form
  id="page"
  autocomplete="off"
  class="page -mb-12"
  out:fly|global={{ duration: 100, y: 25 }}
  on:submit|preventDefault={handleSubmit}
  in:fly|global={{ duration: 200, y: 25, delay: 100 }}
>
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0 py-2">
      <h1 class="text-lg font-medium leading-6 sm:truncate">
        {purchase.id ? $_('Edit Purchase') : $_('Create Purchase')}
      </h1>
    </div>
    <a use:link href="/purchases" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Purchases')} </a>
  </div>

  <div id="listings" class="flex-1 flex flex-col pb-4 items-stretch overflow-x-auto">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="flex-1 px-6 py-4 divide-y divide-dark-200 dark:divide-dark-700">
        <div class="pb-6 divide-y divide-dark-200 dark:divide-dark-700">
          <div>
            <p class="mt-1 text-sm">
              {$_(params.id ? 'Please fill the form to update purchase.' : 'Please fill the form to add new purchase.')}
            </p>

            <div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
              <div class="sm:col-span-3">
                <label for="date" class="label"> {$_('Date')} </label>
                <div class="mt-1">
                  <!-- <input type="date" bind:value="{purchase.date}" name="date" id="date" class="input" /> -->
                  <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={purchase.date} />
                </div>
                <FormError errors={form_errors} key="date" />
              </div>

              <div class="sm:col-span-3">
                <label for="reference" class="label"> {$_('Reference')} </label>
                <div class="mt-1 relative rounded-md shadow-xs">
                  <input type="text" bind:value={purchase.reference} name="reference" id="reference" class="input" />
                  <button aria-label="{$_('Generate')}"
                    type="button"
                    on:click={generateReference}
                    class="absolute inset-y-0 ltr:right-0 rtl:left-0 px-3 flex items-center text-dark-500 dark:text-dark-400 hover:text-dark-700 dark:hover:text-dark-300 hover:bg-dark-200 dark:hover:bg-dark-900 rounded-r-md"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fill-rule="evenodd"
                        d="M9.243 3.03a1 1 0 01.727 1.213L9.53 6h2.94l.56-2.243a1 1 0 111.94.486L14.53 6H17a1 1 0 110 2h-2.97l-1 4H15a1 1 0 110 2h-2.47l-.56 2.242a1 1 0 11-1.94-.485L10.47 14H7.53l-.56 2.242a1 1 0 11-1.94-.485L5.47 14H3a1 1 0 110-2h2.97l1-4H5a1 1 0 110-2h2.47l.56-2.243a1 1 0 011.213-.727zM9.03 8l-1 4h2.938l1-4H9.031z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </button>
                </div>
                <FormError errors={form_errors} key="reference" />
              </div>

              <div class="sm:col-span-3">
                <label for="supplier" class="label"> {$_('Supplier')} </label>
                <div class="mt-1 flex">
                  <div class="relative flex items-stretch grow focus-within:z-10">
                    <Select
                      id="supplier"
                      valueKey="id"
                      labelKey="name"
                      extraClass={canAddSupplier ? 'input-group' : ''}
                      suggestions={suppliers}
                      bind:value={purchase.supplier}
                      updateCurrent={selectedSupplier}
                    />
                  </div>
                  {#if canAddSupplier}
                    <button
                      type="button"
                      title={$_('Add Supplier')}
                      on:click={openAddSupplier}
                      class="-ml-px relative inline-flex items-center justify-center px-2.5 border border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-700 text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800 focus:outline-hidden focus:z-10 focus:ring-2 focus:ring-offset-0 focus:ring-primary-300 ltr:rounded-r-md rtl:rounded-l-md"
                    >
                      <span class="sr-only">{$_('Add Supplier')}</span>
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path
                          fill-rule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                          clip-rule="evenodd"
                        ></path>
                      </svg>
                    </button>
                  {/if}
                </div>
                <FormError errors={form_errors} key="supplier" />
              </div>

              <div class="sm:col-span-3">
                <label for="status" class="label"> {$_('Status')} </label>
                <div class="mt-1">
                  <Select id="status" bind:value={purchase.status} suggestions={['Pending', 'Ordered', 'Completed']} />
                </div>
                <FormError errors={form_errors} key="status" />
              </div>

              <div class="sm:col-span-6 p-3 lg:p-4 rounded-md border border-dark-200 dark:border-dark-700">
                <AutoComplete
                  labelKey="name"
                  id="product-search"
                  hideEmptyState={true}
                  loadOptions={searchProducts}
                  on:select={handleProductSelect}
                  placeholder={$_('Scan barcode or type to search product')}
                />
                <FormError errors={form_errors} key="items" />

                {#if purchase.items && purchase.items.length}
                  <div class="mt-6">
                    <ol class="divide-y divide-dark-200 dark:divide-dark-700">
                      <li class="hidden lg:block">
                        <div class="px-4 py-3 sm:px-6 min-w-0 w-full flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                          <div class="-ml-3 mr-4 flex-1 w-full flex items-center">
                            {$_('Product')}
                          </div>
                          <div class="flex flex-col sm:flex-row sm:justify-end items-center gap-4 -mr-4 lg:max-w-2xl">
                            <div class="w-full flex items-center justify-end gap-4">
                              <p class="font-normal w-24">{$_('Price')}</p>
                              <p class="font-normal text-center w-24">{$_('Qty')}</p>
                            </div>
                            <div class="w-full flex items-center justify-end gap-4">
                              <div class="ltr:text-right rtl:text-left font-bold w-20">{$_('Discount')}</div>
                              <div class="ltr:text-right rtl:text-left font-bold w-20">{$_('Tax')}</div>
                              <div class="ltr:text-right rtl:text-left font-bold w-20">{$_('Subtotal')}</div>
                            </div>
                          </div>
                        </div>
                      </li>
                      {#each purchase.items as item, index}
                        <li transition:fly|global={{ duration: 200, y: -25 }}>
                          <div class="px-4 py-3 sm:px-6 min-w-0 w-full flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div class="ltr:-ml-4 ltr:mr-4 rtl:-mr-4 rtl:ml-4 flex-1 w-full flex items-center">
                              <p class="-ml-4 mr-4 w-8 text-right">{index + 1}.</p>
                              <button
                                type="button"
                                on:click={() => showItemModal(item)}
                                class="transition-all -ml-2 hover:-my-1 px-2 rounded-md hover:py-1 hover:bg-dark-100 dark:hover:bg-dark-900 focus:outline-hidden focus:border-transparent focus:ring-0"
                              >
                                {item.name} ({item.code})
                              </button>
                            </div>
                            <div class="flex flex-col sm:flex-row sm:justify-end items-center gap-4 -mr-4 lg:max-w-2xl">
                              <div class="w-full sm:w-auto flex items-center justify-end gap-4">
                                <p class="font-normal w-1/2 sm:w-24">
                                  <input
                                    id="cost"
                                    step="0.01"
                                    name="cost"
                                    type="number"
                                    class="input"
                                    bind:value={item.cost}
                                    placeholder={$_('Cost')}
                                  />
                                </p>
                                <p class="font-normal w-1/2 sm:w-24">
                                  <InputNumber bind:value={item.quantity} />
                                </p>
                              </div>
                              <div class="w-full sm:w-auto flex items-center justify-end gap-4">
                                <div class="ltr:text-right rtl:text-left w-20">{format_number(item.discount_amount)}</div>
                                <div class="ltr:text-right rtl:text-left w-20">{format_number(item.tax_amount)}</div>
                                <div class="ltr:text-right rtl:text-left font-bold w-20">{format_number(item.total)}</div>
                              </div>
                            </div>
                          </div>
                          {#if !$_app_settings.overselling && item.out_of_stock}
                            <div class="-mt-3 ltr:ml-4 rtl:mr-4 mb-2 text-error-500">
                              {item.available <= 0 ? $_('Item is out of stock.') : $_('Item does not have the ordered quantity.')}
                            </div>
                          {/if}
                        </li>
                      {/each}
                      <li>
                        <div class="px-4 py-3 sm:px-6 min-w-0 w-full flex flex-col sm:flex-row lg:items-end lg:justify-between gap-4">
                          <div class="hidden sm:flex -ml-3 mr-4 flex-1 w-full items-center">
                            {$_('Total')}
                          </div>
                          <div class="flex flex-col sm:flex-row justify-end items-center gap-4 -mr-4 lg:max-w-2xl">
                            <div></div>
                            <div class="w-full flex items-end justify-end gap-4">
                              <div class="ltr:text-right rtl:text-left w-20">
                                {#if purchase.order_discount_amount && purchase.product_discount_amount != purchase.total_discount_amount}
                                  <div>{format_number(purchase.product_discount_amount)}</div>
                                  <div class=" border-b dark:border-dark-700">
                                    + {format_number(purchase.order_discount_amount)}
                                  </div>
                                {/if}
                                <div class="font-bold">{format_number(purchase.total_discount_amount)}</div>
                              </div>
                              <div class="ltr:text-right rtl:text-left w-20">
                                {#if purchase.order_tax_amount && purchase.product_tax_amount != purchase.total_tax_amount}
                                  <div>{format_number(purchase.product_tax_amount)}</div>
                                  <div class=" border-b dark:border-dark-700">
                                    + {format_number(purchase.order_tax_amount)}
                                  </div>
                                {/if}
                                <div class="font-bold">{format_number(purchase.total_tax_amount)}</div>
                              </div>
                              <div class="ltr:text-right rtl:text-left w-20">
                                {#if purchase.total != purchase.grand_total}
                                  <div>{format_number(purchase.total)}</div>
                                  <div class=" border-b dark:border-dark-700">&nbsp;</div>
                                {/if}
                                <div class="font-bold">{format_number(purchase.grand_total)}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    </ol>
                  </div>
                {/if}
              </div>

              {#if taxes && taxes.length}
                <div class="sm:col-span-5">
                  <label for="tax" class="label"> {$_('Taxes')} </label>
                  <div class="mt-1">
                    <Select
                      id="tax"
                      valueKey="id"
                      labelKey="name"
                      multiple={true}
                      clearable={false}
                      searchable={false}
                      suggestions={taxes}
                      bind:value={purchase.taxes}
                    />
                  </div>
                </div>

                <div class="">
                  <label for="tax_method" class="label"> {$_('Tax Method')} </label>
                  <div class="mt-1">
                    <Select id="tax_method" value={purchase.tax_method} suggestions={['Inclusive', 'Exclusive']} />
                  </div>
                  <FormError errors={form_errors} key="tax_method" />
                </div>
              {/if}

              <div class="sm:col-span-3">
                <label for="discount" class="label"> {$_('Discount')} </label>
                <div class="mt-1">
                  <input type="text" on:keydown={onlyDiscount} bind:value={purchase.discount} id="discount" class="input" />
                </div>
                <FormError errors={form_errors} key="discount" />
              </div>

              <div class="sm:col-span-3">
                <label for="due_date" class="label"> {$_('Due Date')} </label>
                <div class="mt-1">
                  <!-- <input type="date" bind:value="{purchase.due_date}" name="due_date" id="due_date" class="input" /> -->
                  <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={purchase.due_date} />
                </div>
                <FormError errors={form_errors} key="due_date" />
              </div>

              <div class="sm:col-span-6">
                <label for="note" class="label"> {$_('Note')} </label>
                <div class="mt-1">
                  <textarea rows="3" bind:value={purchase.note} name="note" id="note" class="input"></textarea>
                </div>
                <FormError errors={form_errors} key="note" />
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
  {#if !loading}
    <div class="self-end w-full border-t border-dark-200 dark:border-dark-700 pt-2 pb-2.5 px-6 bg-dark-50 dark:bg-dark-900">
      <div class="flex justify-end">
        <a use:link href="/purchases" class="btn-secondary"> {$_('Cancel')} </a>
        <button type="submit" class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Save')} </button>
      </div>
    </div>
  {/if}
</form>

{#if showModal}
  <Modal on:close={() => hideItemModal()} closeable={false} maxWidth="max-w-lg">
    {#if selected}
      <div class="-m-6 flex-1 overflow-y-auto focus:outline-hidden">
        <div class="flex items-center justify-between border-b border-dark-200 dark:border-dark-700 py-4 px-6">
          <h1 class="text-lg font-medium leading-6 sm:truncate">
            {selected.name}
          </h1>
          <button
            type="button"
            on:click={hideItemModal}
            class="bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
          >
            <span class="sr-only">{$_('Close')}</span>
            <svg
              class="h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="pt-4 px-4 sm:px-6">
          <div class="gap-y-6 grid grid-cols-2 gap-x-4">
            <div>
              <label for="quantity" class="label"> {$_('Quantity')} </label>
              <div class="mt-1">
                <!-- <input step="0.01" id="quantity" type="number" name="quantity" class="input" bind:value="{selected.quantity}" /> -->
                <InputNumber bind:value={selected.quantity} width="w-full" />
              </div>
              <FormError errors={form_errors} key="quantity" />
            </div>

            <div>
              <label for="cost" class="label"> {$_('Price')} </label>
              <div class="mt-1">
                <input step="0.01" id="cost" type="number" name="cost" class="input" bind:value={selected.cost} />
              </div>
              <FormError errors={form_errors} key="cost" />
            </div>

            <div>
              <label for="discount" class="label"> {$_('Discount')} </label>
              <div class="mt-1">
                <input id="discount" type="text" class="input" name="discount" on:keypress={onlyDiscount} bind:value={selected.discount} />
              </div>
              <FormError errors={form_errors} key="discount" />
            </div>

            {#if taxes && taxes.length}
              <div>
                <label for="tax_method" class="label"> {$_('Tax Method')} </label>
                <div class="mt-1">
                  <Select id="tax_method" value={selected.tax_method} suggestions={['Inclusive', 'Exclusive']} />
                </div>
                <FormError errors={form_errors} key="tax_method" />
              </div>

              <div class="col-span-2">
                <label for="tax" class="label"> {$_('Taxes')} </label>
                <div class="mt-1">
                  <Select
                    id="tax"
                    valueKey="id"
                    labelKey="name"
                    multiple={true}
                    clearable={false}
                    searchable={false}
                    suggestions={taxes}
                    bind:value={selected.taxes}
                  />
                </div>
                <FormError errors={form_errors} key="taxes" />
              </div>
            {/if}

            {#if units && units.length}
              {#if units.length}
                <div class="col-span-2">
                  <label for="unit" class="label"> {$_('Unit')} </label>
                  <div class="mt-1">
                    <Select
                      id="unit"
                      labelKey="name"
                      valueKey="code"
                      bind:value={unit}
                      clearable={false}
                      searchable={false}
                      suggestions={units}
                      on:update={e => (selected.unit_name = e.detail.name)}
                    />
                  </div>
                  <FormError errors={form_errors} key="unit" />
                </div>
              {/if}
            {/if}

            <div class="col-span-2 border-t dark:border-dark-700 -mx-6 py-4 px-6">
              <div class="flex justify-end">
                <!-- <button type="button" class="btn-secondary" on:click="{() => hideItemModal()}"> {$_('Cancel')} </button> -->
                <button type="button" on:click={() => updateItem()} class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Update')} </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </Modal>
{/if}

{#if addSupplier}
  <Modal on:close={() => (addSupplier = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <SupplierForm supplier={newSupplier} on:done={supplierAdded} on:close={() => (addSupplier = false)} />
  </Modal>
{/if}
