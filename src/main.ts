import { error } from '@tauri-apps/plugin-log';
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

// Record anything the Content Security Policy (tauri.conf.json) blocks in the app log, so a
// legitimate feature broken by the policy shows up in "Open Logs" instead of failing silently.
document.addEventListener('securitypolicyviolation', e => {
  error(`CSP blocked ${e.effectiveDirective}: ${e.blockedURI || 'inline'} (${e.sourceFile || 'unknown'}:${e.lineNumber})`).catch(() => {});
});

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
