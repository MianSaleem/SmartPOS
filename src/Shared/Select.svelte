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

// svelte-select v6 uses callback props that receive the payload directly (no event.detail)
function cleared(removed) {
  value = multiple ? [] : null;
  update(removed);
}

function selected(selection) {
  if (multiple) {
    value = selection.map(opt => (opt[valueKey] ? opt[valueKey] : opt));
  } else {
    value = selection && selection[valueKey] ? selection[valueKey] : selection;
  }
  update(selection);
}
</script>

<div class="w-full">
  {#if label}
    <label for="{id}" class="label mb-1">{$_(label)}</label>
  {/if}

  <Select
    id="{id}"
    onfocus="{e => dispatch('focus', e)}"
    oninput="{v => dispatch('input', v)}"
    name="{name}"
    label="{labelKey}"
    itemId="{valueKey}"
    debounceWait="{250}"
    hasError="{!!error}"
    onclear="{cleared}"
    items="{suggestions}"
    multiple="{multiple}"
    disabled="{disabled}"
    bind:value="{current}"
    onchange="{selected}"
    clearable="{clearable}"
    searchable="{searchable}"
    showChevron="{showChevron}"
    class="select {extraClass}"
    loadOptions="{loadOptions}"
    bind:filterText="{filterText}"
    hideEmptyState="{hideEmptyState}"
    placeholder="{placeholder ? placeholder : label ? $_(label) : ''}"
    inputAttributes="{{ autocomplete: 'none' }}">
    {#snippet chevronIcon()}
      <svg
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        class="w-6 h-6 text-dark-400 dark:text-dark-500">
        <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 15L12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9"></path>
      </svg>
    {/snippet}
  </Select>
  {#if error}
    <p class="mt-1 text-sm text-error-600" id="email-error">{String(error).split(/<br\s*\/?>/)[0]}</p>
  {/if}
</div>
