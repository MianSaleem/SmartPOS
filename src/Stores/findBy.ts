import { _db, _rdb } from './Setup';

// All record types share one database, so a lookup by a data field (code, name, phone) has to keep only
// docs of the wanted type, or e.g. a category code would block a product with the same code.
// relational-pouch ids are "<type without the first _>_<n>_<id>", so the _id prefix identifies the type
// (also for older records saved without data.table).
export async function findByField(type: string, plural: string, field: string, value: any): Promise<any[]> {
  const key = `data.${field}`;
  const index = await _db.createIndex({ index: { fields: [key] } });
  const res = await _db.find({ use_index: [index.id], selector: { [key]: value } });
  const prefix = type.replace('_', '') + '_';
  const docs = res.docs.filter(d => typeof d._id === 'string' && d._id.startsWith(prefix));
  if (!docs.length) return [];
  const data = await _rdb.rel.parseRelDocs(type, docs);
  return data[plural] || [];
}
