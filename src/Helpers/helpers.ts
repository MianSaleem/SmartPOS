import { Setting } from '@models/Setting';
import { _app_settings, _settings } from '@stores/AppData';
import { notifications } from '@stores/Notifications';
import { _product } from '@stores/Product';
import { _db } from '@stores/Setup';
import { invoke } from '@tauri-apps/api/core';
import { appDataDir, appLogDir, downloadDir, join } from '@tauri-apps/api/path';
import { save } from '@tauri-apps/plugin-dialog';
import { exists, mkdir, readDir, remove, writeTextFile } from '@tauri-apps/plugin-fs';
import { error } from '@tauri-apps/plugin-log';
import { openPath, openUrl } from '@tauri-apps/plugin-opener';
import ansiRegex from 'ansi-regex';
import dayjs from 'dayjs';
import { get } from 'svelte/store';
import { ulid } from 'ulid';

import wcwidth from 'wcwidth';

var ANSI_REGEX = ansiRegex();

export async function openNative(page: string) {
  if (/^(https?|mailto|tel):/i.test(page)) {
    await openUrl(page);
  } else {
    await openPath(page);
  }
}

export async function openLogs() {
  const logFile = await join(await appLogDir(), 'SmartPOS.log');
  await openNative(logFile).catch(error);
}

export function format_decimal(n) {
  const settings = get(_app_settings);
  return Number(Number(n || 0).toFixed(settings.decimal_points || 0));
}

export function calculate_discount(amount, discount) {
  if (!discount) {
    return 0;
  }

  if (discount.includes('%')) {
    discount = discount.slice(0, -1);
    return Number((Number(amount) * Number(discount)) / 100);
  }
  return Number(discount);
}

export function calculate_tax(amount, rate, method = 'Exclusive') {
  if (method == 'Inclusive') {
    return Number((Number(amount) * Number(rate)) / (100 + Number(rate)));
  }
  return Number((Number(amount) * Number(rate)) / 100);
}

export function format_number(n) {
  const settings = get(_app_settings);
  return Number(n || 0).toLocaleString(settings.number_format, {
    minimumFractionDigits: settings.decimal_points || 0,
    maximumFractionDigits: settings.decimal_points || 0,
  });
}

// Formats a monetary amount with the configured currency (settings.currency_code), shown as its
// symbol or code per settings.currency_display ('symbol' default, or 'code'). With no currency
// set it behaves exactly like format_number. A currency_code that is not a valid ISO 4217 code
// (e.g. a symbol like '$' or 'Rs' typed by the user) is shown as-is before the amount.
export function format_currency(n) {
  const settings = get(_app_settings) || {};
  const value = Number(n || 0);
  const decimals = Number(settings.decimal_points || 0);
  const code = String(settings.currency_code || '')
    .trim()
    .toUpperCase();
  if (!code) {
    return format_number(n);
  }
  try {
    return new Intl.NumberFormat(settings.number_format || undefined, {
      style: 'currency',
      currency: code,
      currencyDisplay: settings.currency_display === 'code' ? 'code' : 'symbol',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  } catch {
    const formatted = Math.abs(value).toLocaleString(settings.number_format, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${value < 0 ? '-' : ''}${code} ${formatted}`;
  }
}

export function format_quantity(n) {
  const settings = get(_app_settings);
  return Number(n || 0).toLocaleString(settings.number_format, {
    minimumFractionDigits: settings.quantity_decimal_points || 0,
    maximumFractionDigits: settings.quantity_decimal_points || 0,
  });
}

export function format_quantity_decimal(n) {
  const settings = get(_app_settings);
  return Number(Number(n || 0).toFixed(settings.quantity_decimal_points || 0));
}

async function referencesInTable(table: string): Promise<string[]> {
  const res = await _db.createIndex({ index: { fields: ['data.table', 'data.reference'] } });
  const result = await _db.find({
    use_index: [res.id],
    selector: { 'data.table': table, 'data.reference': { $exists: true } },
    fields: ['data.reference'],
  });
  return result.docs.map(d => String(d.data.reference));
}

// Generates the user-facing `reference` for a record, per the reference_format setting:
// 'ulid' (default), 'sequence' (00001, 00002... counted per table over numeric references
// already in use, so existing ULID references are ignored), or 'random' (a random number with
// reference_random_digits digits, 5-8, that is not already used in that table).
// Internal record ids always stay ULID regardless of this setting.
export async function generateReference(table: string): Promise<string> {
  const settings = get(_app_settings) || {};
  const format = settings.reference_format || 'ulid';

  if (format === 'sequence') {
    const references = await referencesInTable(table);
    const max = references.reduce((m, r) => (/^\d+$/.test(r) ? Math.max(m, Number(r)) : m), 0);
    return String(max + 1).padStart(5, '0');
  }

  if (format === 'random') {
    const digits = Math.min(8, Math.max(5, Number(settings.reference_random_digits) || 6));
    const min = 10 ** (digits - 1);
    const existing = new Set(await referencesInTable(table));
    for (let attempt = 0; attempt < 20; attempt++) {
      const candidate = String(min + Math.floor(Math.random() * 9 * min));
      if (!existing.has(candidate)) {
        return candidate;
      }
    }
    return ulid();
  }

  return ulid();
}

export function format_date(d) {
  if (!d) {
    return '';
  }
  const settings = get(_app_settings);
  return new Date(d).toLocaleDateString(settings.date_format);
}

export function format_datetime(d) {
  if (!d) {
    return '';
  }
  const settings = get(_app_settings);
  return new Date(d).toLocaleString(settings.date_format);
}

export function readFileAsync(file) {
  return new Promise((resolve, reject) => {
    let reader = new FileReader();

    reader.onload = () => {
      resolve(reader.result);
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function base64ToArrayBuffer(base64) {
  var binary_string = window.atob(base64);
  var len = binary_string.length;
  var bytes = new Uint8Array(len);
  for (var i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
}

function length(str) {
  str += '';
  try {
    var s = str.replace(ANSI_REGEX, '');
    return wcwidth == null ? s.length : wcwidth(s);
  } catch (e) {
    return str.length;
  }
}

export function padString(str, num = 42, left = false) {
  if (str.length > num) {
    return str.slice(0, num) + '...';
  } else {
    var len = length(str);
    var pad = num > len ? Array(num - len + 1).join(' ') : '';
    return left ? pad + str : str + pad;
  }
}

export async function json2Csv(json) {
  const items = json.data;
  const replacer = (key, value) => (value === null ? '' : value);
  const header = Object.keys(items[0]);
  const csv = [header.join(','), ...items.map(row => header.map(col => JSON.stringify(row[col], replacer)).join(','))].join('\r\n');
  return csv;
}

export async function openBackups() {
  let dataDirPath = await appDataDir();
  dataDirPath += 'Backups';
  await openNative(dataDirPath);
}

export async function backupDatabase(dataDir = false, action = '', days = 7, force = false) {
  let filePath = '';
  if (dataDir) {
    let hours = 1;
    let last_backup_at = localStorage.getItem('last_backup_at');
    if (last_backup_at) {
      hours = dayjs().diff(dayjs(last_backup_at), 'hours');
    }

    if (hours >= 0) {
      const settings = get(_app_settings);
      let data = await _db.allDocs({ include_docs: true, attachments: true }).then(JSON.stringify);

      const backupDir = await join(await appDataDir(), 'Backups');
      let ep = await exists(backupDir);
      if (!ep) {
        await mkdir(backupDir, { recursive: true });
      }
      if (action == 'open' || action == 'close') {
        const entries = await readDir(backupDir);
        const days_before = dayjs().subtract(days, 'day');
        for await (const entry of entries) {
          if (entry.name.includes('.db')) {
            let date_string = entry.name.replace('open-', '').replace('close-', '').replace('.db', '').split('-');
            let date = dayjs(`${date_string[0]}-${date_string[1]}-${date_string[2]}T${date_string[3]}:${date_string[4]}:${date_string[5]}`);
            if (date.isBefore(days_before)) {
              await remove(await join(backupDir, entry.name));
            }
          }
        }
      }
      filePath = await join(backupDir, action + '-' + dayjs().format('YYYY-MM-DD-HH-mm-ss-SSS') + '.db');
      if (settings.drive_access_token) {
        try {
          await invoke('upload_file_to_drive', {
            contents: data,
            accessToken: settings.drive_access_token,
            clientId: settings.drive_client_id || '',
            clientSecret: settings.drive_client_secret || '',
            filePath: filePath.replace('open', 'SmartPOS').replace('close', 'SmartPOS'),
          }).catch(async e => {
            error(e.message);
            let app_settings = await _settings.$get();
            let settings = new Setting();
            settings.fromObject(app_settings);
            settings.drive_access_token = null;
            await _settings.$update(settings);
            throw new Error(e);
          });
        } catch (e) {
          error(e);
          notifications.error('Please reconnect your drive. Error: ' + e.message);
        }
      }
      localStorage.setItem('last_backup_at', dayjs().toISOString());
    }
  } else {
    if (force) {
      const backupDir = await join(await appDataDir(), 'Backups');
      if (!(await exists(backupDir))) {
        await mkdir(backupDir, { recursive: true });
      }
      filePath = await join(backupDir, 'Backup-' + dayjs().format('YYYY-MM-DD-HH-mm-ss-SSS') + '.db');
    } else {
      const downloadDirPath = await downloadDir();
      filePath = await save({
        title: 'Backup database',
        defaultPath: await join(downloadDirPath, 'Backup-' + dayjs().format('YYYY-MM-DD-HH-mm-ss-SSS') + '.db'),
      });
    }
  }
  if (filePath) {
    let data = await _db.allDocs({ include_docs: true, attachments: true }).then(JSON.stringify);
    return writeTextFile(filePath, data)
      .then(fileRes => {
        return { done: true, filePath };
      })
      .catch(err => error(err));
  }
  return { done: false };
}

export async function updateProductsTrail(items, type, model, model_id, details = '') {
  for await (const item of items) {
    let product = await _product.$get(item.product?.id || item.product);
    product.trail = await product.trail[type](item.quantity, model, model_id, details);
    await _product.$update(product.id, product);
  }
}
