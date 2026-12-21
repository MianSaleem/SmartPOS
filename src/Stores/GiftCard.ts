import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { error } from '@tauri-apps/plugin-log';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _gift_card = {
  $all: async function () {
    let result = await _rdb.rel.find('gift_card');
    return result.gift_cards;
  },

  $create: function (data: any) {
    const gift_card = {
      ...data,
      id: ulid(),
      table: 'gift_cards',
      balance: data.amount,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return _rdb.rel.save('gift_card', gift_card);
  },

  $delete: function (gift_card: any) {
    return _rdb.rel.del('gift_card', gift_card);
  },

  $get: function (id: any) {
    return _rdb.rel.find('gift_card', id);
  },

  $findByNumber: async function (number: string, include_docs = false) {
    return await _db
      .createIndex({ index: { fields: ['data.table', 'data.number'] } })
      .then(async res => {
        let gift_cards = await _db.find({
          include_docs,
          use_index: [res.id],
          selector: { 'data.table': 'gift_cards', 'data.number': number },
        });
        if (include_docs && gift_cards.docs.length) {
          let data = await _rdb.rel.parseRelDocs('gift_card', gift_cards.docs);
          return data.gift_cards[0];
        }
        return !!gift_cards.docs.length;
      })
      .catch(err => error(err));
  },

  $list: async function (page = 1, query = '') {
    const settings = get(_app_settings);
    if (normalizeSearchQuery(query)) {
      const all = await _rdb.rel.find('gift_card');
      const filtered = filterBySearch(all.gift_cards || [], query, ['number']);
      return { total_db_rows: filtered.length, ...paginateRows(filtered, page, Number(settings.rows_per_page || 10)) };
    }
    const limit = Number(settings.rows_per_page || 10) + 1;

    let opts = { limit, startkey: null };
    const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    if (page > 1 && page > previous_page) {
      opts.startkey = next_page_start_key;
    } else if (page > 1 && page < previous_page && previous_page_start_keys[page]) {
      opts.startkey = previous_page_start_keys[page];
    }
    // const rows = await _rdb.rel.find('gift_card', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('gift_card', opts); // without skip
    const total = await _db.allDocs({ startkey: 'giftcard', endkey: 'giftcard\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'gift_cards' ? emit('gift_cards') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_gift_card = rows.gift_cards.pop();
      next_page_start_key = next_gift_card.id;
      next_gift_card = null;
    }
    previous_page = page;
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows: rows.gift_cards };
  },

  $update: async function (id: any, gift_card: any) {
    gift_card.updated_at = new Date().toISOString();
    return await _rdb.rel.save('gift_card', gift_card);
  },
};
