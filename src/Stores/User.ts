import { error } from '@tauri-apps/plugin-log';
import aes from 'crypto-js/aes';
import Utf8 from 'crypto-js/enc-utf8';
import sha1 from 'crypto-js/sha1';
import sha256 from 'crypto-js/sha256';
import { ulid } from 'ulid';

import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

const APPKEY = 'soMeSecretKey';

// Staff card login codes are random secrets. Older codes were sha256(user id), which anyone could
// compute (the default admin's id is always "_admin"), so those are refused at login.
function newCardToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function hasLegacyCardToken(user: any): boolean {
  return !user.hash || user.hash == sha256(user.id).toString();
}

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _user = {
  $all: async function () {
    let result = await _rdb.rel.find('user');
    return result.users;
  },

  $changePassword: async function (current, newPassword) {
    let user = localStorage.getItem('logged_user');
    let logged_user = await this.$get(user.id);
    if (logged_user.password != sha1(current).toString()) {
      return { success: false, message: 'Current password not match, please type again.' };
    }
    return await this.$updatePassword(logged_user.id, newPassword);
  },

  $create: async function (data: any) {
    var user = {
      ...data,
      table: 'users',
      id: data.id || ulid(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (!user.questions) {
      user.questions = [];
    }

    user.hash = newCardToken();
    user.password = sha1(user.password).toString();
    return await _rdb.rel.save('user', user);
  },

  $delete: async function (user: any) {
    let data = await _db.find({
      limit: 1,
      selector: { 'data.user': user.id },
    });

    if (data.docs.length) {
      return 'Unable to delete user, it attached to other records.';
    }

    return _rdb.rel.del('user', user);
  },

  $findByUsername: async function (username: any, include_docs = false) {
    return await _db
      .createIndex({ index: { fields: ['data.username'] } })
      .then(async res => {
        let users = await _db.find({ use_index: [res.id], selector: { 'data.username': username } });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('user', users.docs);
          if (data.users[0] && data.users[0].questions) {
            data.users[0].questions = data.users[0].questions.map(q => {
              var bytes = aes.decrypt(q.answer, APPKEY);
              q.answer = bytes.toString(Utf8);
              return q;
            });
          }
          return data.users && data.users.length ? data.users[0] : false;
        }
        return !!users.docs.length;
      })
      .catch(err => error(err));
  },

  $get: async function (id: string) {
    let { users } = await _rdb.rel.find('user', id);
    if (!users.length) {
      return null;
    }
    if (users[0].questions) {
      users[0].questions = users[0].questions.map(q => {
        var bytes = aes.decrypt(q.answer, APPKEY);
        q.answer = bytes.toString(Utf8);
        return q;
      });
    }
    return users[0];
  },

  $list: async function (page = 1, query = '') {
    const settings = get(_app_settings);
    if (normalizeSearchQuery(query)) {
      const all = await _rdb.rel.find('user');
      const filtered = filterBySearch(all.users || [], query, ['name', 'username', 'email', 'phone', 'group']);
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
    // const rows = await _rdb.rel.find('user', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('user', opts); // without skip
    const total = await _db.allDocs({ startkey: 'user', endkey: 'user\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'users' ? emit('users') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_user = rows.users.pop();
      next_page_start_key = next_user.id;
      next_user = null;
    }
    previous_page = page;
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows: rows.users };
  },

  $login: async function (username: string, password: string) {
    let { users } = await _rdb.rel.find('user');
    let user = users.find(u => u.username == username);
    if (user) {
      if (!user.active) {
        return { success: false, message: 'User account is not active.' };
      }
      if (user.password == sha1(password).toString()) {
        delete user.hash;
        delete user.password;
        user.questions = user.questions ? user.questions.map(q => q.question) : null;
        localStorage.setItem('logged_user', JSON.stringify(user));
        sessionStorage.setItem('logged_user', JSON.stringify(user));
        return { success: true, user };
      }
      return { success: false, message: 'Password not match, please type again.' };
    }
    return { success: false, message: 'User not found, please check the username again.' };
  },

  $loginWithHash: async function (hashstring: string) {
    if (hashstring.includes(':::')) {
      let [username, hash] = hashstring.split(':::');
      let { users } = await _rdb.rel.find('user');
      let user = hash && users.find(u => u.hash == hash && !hasLegacyCardToken(u));
      if (user) {
        if (!user.active) {
          return { success: false, message: 'User account is not active.' };
        } else if (username != user.username) {
          return { success: false, message: 'User mismatch detected.' };
        }
        delete user.hash;
        delete user.password;
        user.questions = user.questions ? user.questions.map(q => q.question) : null;
        localStorage.setItem('logged_user', JSON.stringify(user));
        sessionStorage.setItem('logged_user', JSON.stringify(user));
        return { success: true, user };
      }
      return { success: false, message: 'User not found, please try again or contact admin.' };
    }
  },

  // Returns the user's staff card code, first replacing a legacy (guessable) one.
  $cardToken: async function (id: string) {
    let { users } = await _rdb.rel.find('user', id);
    if (!users.length) {
      return null;
    }
    return hasLegacyCardToken(users[0]) ? await this.$regenerateCardToken(id) : users[0].hash;
  },

  // Issues a new staff card code; previously printed cards stop working.
  $regenerateCardToken: async function (id: string) {
    // Read the raw doc (not via $get) so the encrypted security answers are saved back unchanged.
    let { users } = await _rdb.rel.find('user', id);
    if (!users.length) {
      return null;
    }
    let user = users[0];
    user.hash = newCardToken();
    user.updated_at = new Date().toISOString();
    await _rdb.rel.save('user', user);
    return user.hash;
  },

  $total: async function () {
    return await _rdb.rel.find('user', { limit: 1 });
  },

  $update: async function (id: string, user: any) {
    // Use the raw stored doc, not $get: $get decrypts the security answers, and copying those would
    // save them back in plain text.
    let { users } = await _rdb.rel.find('user', id);
    let u = users[0];
    user.hash = u.hash;
    user.questions = u.questions;
    // Latest revision, so an edit isn't rejected as a conflict when the doc changed after the list
    // loaded (for example a new staff card code).
    user.rev = u.rev;
    if (user.password) {
      user.password = sha1(user.password).toString();
    } else {
      user.password = u.password;
    }
    user.updated_at = new Date().toISOString();
    return _rdb.rel.save('user', user);
  },

  $updatePassword: async function (id: string, password: any) {
    let u = await this.$get(id);
    if (password) {
      u.password = sha1(password).toString();
    }
    if (u.questions) {
      u.questions = u.questions.map(q => {
        q.answer = aes.encrypt(q.answer, APPKEY).toString();
        return q;
      });
    }
    u.updated_at = new Date().toISOString();
    return _rdb.rel.save('user', u);
  },

  $updateProfile: async function (id: string, user: any) {
    let u = await this.$get(id);
    user.hash = u.hash;
    user.password = u.password;
    user.questions = user.questions.map(q => {
      q.answer = aes.encrypt(q.answer, APPKEY).toString();
      return q;
    });
    user.updated_at = new Date().toISOString();
    let res = await _rdb.rel.save('user', user);
    delete user.hash;
    delete user.password;
    user.questions = user.questions ? user.questions.map(q => q.question) : null;
    localStorage.setItem('logged_user', JSON.stringify(user));
    sessionStorage.setItem('logged_user', JSON.stringify(user));
    return { success: !!res.id, user };
  },
};
