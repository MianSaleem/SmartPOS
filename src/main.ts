import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';

import { Buffer as BufferPolyfill } from 'buffer';
declare var Buffer: typeof BufferPolyfill;
globalThis.Buffer = BufferPolyfill;

const app = mount(App, {
  target: document.getElementById('app'),
});

export default app;
