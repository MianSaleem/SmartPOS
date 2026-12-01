import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';

import { Buffer as BufferPolyfill } from 'buffer';
declare var Buffer: typeof BufferPolyfill;
globalThis.Buffer = BufferPolyfill;

// macOS and Windows draw their own floating, auto-hiding scrollbars; see the scrollbar section of app.css.
// Set before mounting so the custom scrollbars never flash on those platforms.
if (/Macintosh|Windows/.test(navigator.userAgent)) {
  document.documentElement.classList.add('native-scrollbars');
}

const app = mount(App, {
  target: document.getElementById('app'),
});

export default app;
