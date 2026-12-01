import { writable } from 'svelte/store';

import { _db, _rdb } from './Setup';
import { _app_settings } from './AppData';

export const AppUser = writable(null);
// export const AppUser = (function () {
//   const { subscribe, set } = writable(null);
//   return {
//     subscribe,
//     signout: () => {
//       set(null);
//     },
//     signin: user => {
//       set(user);
//     },
//   };
// })();

export const _data = {
  $sales: async function (user: string) {
    await _db.createIndex({ index: { fields: ['data.user', '_id'] } });
    let result = await _rdb.rel.findHasMany('sale', 'user', user);
    return result.sales;
  },

  $find: async function (type: string, selector: Object) {
    let result = await _db.find(selector);
    return _db.rel.parseRelDocs(type, result.docs);
  },

  $get: async function (type: string, value: any, key: string = 'id') {
    let _id = _db.rel.makeDocID({ type, key: value });
    let result = _db.get(_id);
    let parsedId = _db.parseDocID(result._id);
    result.data.type = parsedId.type;
    result.data.id = parsedId.id;
    return result.data;
  },
};
