import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _printer = {
  $all: async function () {
    let result = await _rdb.rel.find('printer');
    return result.printers;
  },

  $create: function (data: []) {
    const printer = {
      ...data,
      id: ulid(),
      table: 'printers',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return _rdb.rel.save('printer', printer);
  },

  $delete: function (printer: any) {
    return _rdb.rel.del('printer', printer);
  },

  $get: function (id: any) {
    return _rdb.rel.find('printer', id);
  },

  $list: async function (page = 1) {
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10) + 1;

    let opts = { limit, startkey: null };
    const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    if (page > 1 && page > previous_page) {
      opts.startkey = next_page_start_key;
    } else if (page > 1 && page < previous_page && previous_page_start_keys[page]) {
      opts.startkey = previous_page_start_keys[page];
    }
    // const rows = await _rdb.rel.find('printer', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('printer', opts); // without skip
    const total = await _db.allDocs({ startkey: 'printer', endkey: 'printer\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'printers' ? emit('printers') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_printer = rows.printers.pop();
      next_page_start_key = next_printer.id;
      next_printer = null;
    }
    previous_page = page;
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows: rows.printers };
  },

  $update: function (id: any, printer: any) {
    printer.updated_at = new Date().toISOString();
    return _rdb.rel.save('printer', printer);
  },
};
