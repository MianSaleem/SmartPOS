<script lang="ts">
import { _ } from '@app/i18n';
import { onMount } from 'svelte';
import Select from 'svelte-select';
import { createEventDispatcher } from 'svelte';

export let id;
export let value;
export let name = '';
export let error = '';
export let label = '';
export let current = null;
export let extraClass = '';
export let filterText = '';
export let disabled = false;
export let multiple = false;
export let placeholder = '';
export let suggestions = [];
export let clearable = false;
export let labelKey = 'label';
export let searchable = false;
export let showChevron = true;
export let valueKey = 'value';
export let updateCurrent = null;
export let hideEmptyState = false;
export let loadOptions = undefined;

const dispatch = createEventDispatcher();
const update = e => dispatch('update', e);

$: if (updateCurrent) {
  current = updateCurrent;
}

onMount(() => {
  if (value && current === null) {
    if (multiple) {
      current = value.map(opt => {
        return suggestions.find(s => {
          if (s[valueKey]) {
            return s[valueKey] == opt;
          }
          return s == opt;
        });
      });
    } else {
      current = suggestions.find(s => {
        if (s[valueKey]) {
          return s[valueKey] == value;
        }
        return s == value;
      });
    }
  }
});

function cleared(e) {
  value = multiple ? [] : null;
  update(e?.detail);
}

function selected(e) {
  if (multiple) {
    value = e.detail.map(opt => (opt[valueKey] ? opt[valueKey] : opt));
  } else {
    value = e.detail && e.detail[valueKey] ? e.detail[valueKey] : e.detail;
  }
  update(e?.detail);
}
</script>

<div class="w-full">
  {#if label}
    <label for="{id}" class="label mb-1">{$_(label)}</label>
  {/if}

  <Select
    id="{id}"
    on:focus
    on:input
    name="{name}"
    label="{labelKey}"
    itemId="{valueKey}"
    debounceWait="{250}"
    hasError="{!!error}"
    on:clear="{cleared}"
    items="{suggestions}"
    multiple="{multiple}"
    disabled="{disabled}"
    bind:value="{current}"
    on:change="{selected}"
    clearable="{clearable}"
    searchable="{searchable}"
    showChevron="{showChevron}"
    class="select {extraClass}"
    loadOptions="{loadOptions}"
    bind:filterText="{filterText}"
    hideEmptyState="{hideEmptyState}"
    placeholder="{placeholder ? placeholder : label ? $_(label) : ''}"
    inputAttributes="{{ autocomplete: 'none' }}">
    <div slot="chevron-icon">
      <svg
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        class="w-6 h-6 text-dark-400 dark:text-dark-500">
        <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 15L12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9"></path>
      </svg>
    </div>
  </Select>
  {#if error}
    <p class="mt-1 text-sm text-error-600" id="email-error">{@html error}</p>
  {/if}
</div>
