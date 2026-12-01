import './app.css';
import App from './App.svelte';

import { Buffer as BufferPolyfill } from 'buffer';
declare var Buffer: typeof BufferPolyfill;
globalThis.Buffer = BufferPolyfill;

// const app = new App({ target: document.body });
const app = new App({
  target: document.getElementById('app'),
});

export default app;
