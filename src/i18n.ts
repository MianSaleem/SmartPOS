// import fs from 'fs';
import { isTauri } from '@tauri-apps/api/core';
import { error } from '@tauri-apps/plugin-log';
import { derived, writable } from 'svelte/store';
import translations, { languages } from '../src-tauri/resources/Locale/translations';

export const locales = languages;
const isProduction = import.meta.env.PROD;
const _app_settings = JSON.parse(localStorage.getItem('app_settings'));
export const locale = writable(_app_settings?.locale || 'en');

function translate(locale, key, vars) {
  if (!key) throw new Error('no key provided to $_()');
  if (!locale) {
    // @ts-ignore
    if (!isProduction) {
      throw new Error(`No translation for locale "${locale}"`);
    }
    locale = 'en';
  }

  let text = translations[locale][key];

  if (!text) {
    // @ts-ignore
    if (!isProduction) {
      // writeToLangFile(locale, key);
      const message = 'No translation found, locale: ' + locale + ' & key: ' + key;
      // Tauri v2's invoke() throws synchronously outside Tauri, which would break rendering in a browser.
      isTauri() ? error(message) : console.warn(message);
    }
    text = key;
    Object.keys(vars).map(k => {
      const regex = new RegExp(`{{${k}}}`, 'g');
      text = text.replace(regex, vars[k]);
    });
    return text;
  }

  Object.keys(vars).map(k => {
    const regex = new RegExp(`{{${k}}}`, 'g');
    text = text.replace(regex, vars[k]);
  });

  return text;
}

export const _ = derived(
  locale,
  $locale =>
    (key, vars = {}) =>
      translate($locale, key, vars)
);

// function writeToLangFile(locale: string, key: string) {
//   const filePath = `../src/Locale/${locale}.json`;
//   fs.readFile(filePath, 'utf8', (err, jsonString) => {
//     if (err) {
//       console.log('Error reading file:', err);
//       return;
//     }
//     try {
//       const lang = JSON.parse(jsonString);
//       lang[key] = key;
//       fs.writeFile(filePath, JSON.stringify(lang), err => {
//         if (err) console.log('Error writing file:', err);
//       });
//     } catch (err) {
//       console.log('Error parsing JSON string:', err);
//     }
//   });
// }
