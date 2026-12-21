import { error } from '@tauri-apps/plugin-log';
import Pouch from 'pouchdb-browser';
import find from 'pouchdb-find';
import rel from 'relational-pouch';

import { push } from 'svelte-spa-router';
import { schema } from './Schema';

// let _db: any;
Pouch.plugin(find).plugin(rel);
// const db_mode = process.env.APP_DATABASE_MODE;
// const remote_db_url = process.env.APP_DATABASE_URL;
// if (db_mode == 'live' && remote_db_url) {
//   _db = new Pouch(remote_db_url);
// } else {
//   _db = new Pouch('smartpos');
// }
let _db = new Pouch('smartpos');
let _rdb = _db.setSchema(schema);

// The customer view is a second window showing the same app, but it only displays orders
// pushed via Tauri events — it must not open the database. Running compact()/viewCleanup()/
// createIndex() there races the main window's writes on the shared IndexedDB and aborts
// them ("indexed_db_went_bad" / UnknownError). Its URL is /#/?view=customer_view initially.
export const isCustomerView = window.location.href.includes('customer_view');

if (!isCustomerView) {
  _db.viewCleanup().catch(err => error(err));
  _db.compact().catch(err => error(err));
  _db.createIndex({ index: { fields: ['data.sale', '_id'] } }).catch(err => error(err));
  _db.createIndex({ index: { fields: ['data.table', '_id'] } }).catch(err => error(err));
  _db.createIndex({ index: { fields: ['data.product', '_id'] } }).catch(err => error(err));
  _db.createIndex({ index: { fields: ['data.purchase', '_id'] } }).catch(err => error(err));
  _db.createIndex({ index: { fields: ['data.table', 'data.created_at'] } }).catch(err => error(err));
}

async function reloadDB(docs = []) {
  try {
    await _db.destroy();
    _db = new Pouch('smartpos');
    _rdb = _db.setSchema(schema);
    if (docs.length == 0) {
      await push('/register');
    }

    return await _db
      .bulkDocs(docs, { new_edits: false })
      .then(res => {
        console.log('Done', res);
        return { success: true, message: res };
      })
      .catch(err => {
        console.error('Error', err);
        return { error: true, message: err };
      });
  } catch (err) {
    console.log(err);
  }
}

export { _db, _rdb, reloadDB };
