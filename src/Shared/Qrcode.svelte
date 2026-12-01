<script>
import { onMount } from 'svelte';
import { default as QrCode } from 'qrious';

const QRcode = new QrCode();

export let value = '';
export let size = 200;
export let padding = 0;
export let color = '#000';
export let background = '#fff';
export let className = 'qrcode';
export let errorCorrection = 'L';

let image = '';

function generateQrCode() {
  QRcode.set({
    size,
    value,
    // padding,
    background,
    foreground: color,
    level: errorCorrection,
  });

  image = QRcode.toDataURL();
  // image = QRcode.toDataURL('image/jpeg');
}

$: {
  if (value) {
    generateQrCode();
  }
}

onMount(() => {
  generateQrCode();
});
</script>

<img src="{image}" alt="{value}" class="{className}" />
