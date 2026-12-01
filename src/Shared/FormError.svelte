<script lang="ts">
import { _ } from '@app/i18n';

export let key;
export let errors;
</script>

{#if errors && key && errors[key]}
  <div class="text-error-500 text-sm">
    {@html $_(errors[key].split('<br>')[0].replace(/_/g, ' '))}
  </div>
{/if}
