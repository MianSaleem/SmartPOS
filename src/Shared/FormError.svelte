<script lang="ts">
import { _ } from '@app/i18n';

export let key;
export let errors;
</script>

{#if errors && key && errors[key]}
  <div class="text-error-500 text-sm" data-form-error={key}>
    <!-- Plain text: messages can carry data (usernames, file contents, remote errors). Validators
         join several messages with <br>, and only the first is shown. -->
    {$_(
      String(errors[key])
        .split(/<br\s*\/?>/)[0]
        .replace(/_/g, ' ')
    )}
  </div>
{/if}
