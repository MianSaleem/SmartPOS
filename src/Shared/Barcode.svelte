<script lang="ts">
import JsBarcode from 'jsbarcode';

interface Props {
  value: string;
  elementTag?: 'img' | 'canvas' | 'svg';
  options?: JsBarcode.Options;
}

let { value, elementTag = 'img', options = {} }: Props = $props();

// Re-runs whenever `value` or `options` change
function render(node: HTMLImageElement | HTMLCanvasElement | SVGSVGElement) {
  if (!value) return;
  try {
    JsBarcode(node, value, { format: 'CODE128', flat: true, ...options });
  } catch (err) {
    // JsBarcode throws when the value is not valid for the chosen symbology
    console.warn(`Unable to render barcode "${value}":`, err);
  }
}
</script>

{#if elementTag === 'canvas'}
  <canvas {@attach render}></canvas>
{:else if elementTag === 'svg'}
  <svg {@attach render}></svg>
{:else}
  <img {@attach render} alt={value} />
{/if}
