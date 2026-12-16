const path = require('node:path');
const crypto = require('node:crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dhangadhi_fc';
const dbName = process.env.MONGODB_DB || 'dhangadhi_fc';
const NUMBERED = ['news', 'players', 'staff', 'matches', 'products', 'sponsors', 'quotes', 'subscribers', 'messages', 'users', 'orders'];
const STAMPED = ['users', 'orders', 'messages', 'subscribers'];

let client;
let db;

async function initDb() {
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  await client.connect();
  db = client.db(dbName);
  // Every record keeps a simple number called id, so links like /news/3 keep working
  for (const table of NUMBERED) await db.collection(table).createIndex({ id: 1 }, { unique: true });
  await db.collection('settings').createIndex({ key: 1 }, { unique: true });
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('users').createIndex({ verification_token_hash: 1 });
  await db.collection('subscribers').createIndex({ email: 1 }, { unique: true });
  await db.collection('orders').createIndex({ user_id: 1 });
}

const col = (table) => db.collection(table);
const noId = { projection: { _id: 0 } };
// Turns "12" from a web address into the number 12; anything else matches nothing
const toId = (value) => (/^\d{1,12}$/.test(String(value)) ? Number(value) : -1);

async function nextId(table) {
  const result = await db.collection('counters').findOneAndUpdate(
    { _id: table }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' }
  );
  return (result?.value ?? result).seq;
}

function all(table, filter = {}, { sort, limit } = {}) {
  let cursor = col(table).find(filter, noId);
  if (sort) cursor = cursor.sort(sort);
  if (limit) cursor = cursor.limit(limit);
  return cursor.toArray();
}
async function get(table, filter = {}, options = {}) {
  return (await all(table, filter, { ...options, limit: 1 }))[0];
}
async function insert(table, row) {
  const id = await nextId(table);
  const doc = { id, ...row };
  if (STAMPED.includes(table)) doc.created = new Date();
  await col(table).insertOne(doc);
  return { insertId: id, changes: 1 };
}
async function update(table, filter, set) {
  if (!Object.keys(set).length) return { changes: 0 };
  const result = await col(table).updateOne(filter, { $set: set });
  return { changes: result.matchedCount };
}
async function updateAll(table, filter, set) {
  const result = await col(table).updateMany(filter, { $set: set });
  return { changes: result.matchedCount };
}
async function remove(table, filter) {
  const result = await col(table).deleteOne(filter);
  return { changes: result.deletedCount };
}
const count = (table, filter = {}) => col(table).countDocuments(filter);

async function getSetting(key) {
  return (await col('settings').findOne({ key }))?.value;
}
async function setSetting(key, value) {
  return col('settings').updateOne({ key }, { $set: { value } }, { upsert: true });
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}
function checkPassword(password, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), crypto.scryptSync(password, salt, 64));
}
async function newAdminPassword() {
  const password = crypto.randomBytes(9).toString('base64url');
  await setSetting('admin_hash', hashPassword(password));
  return password;
}

module.exports = {
  initDb, getClient: () => client, getDbName: () => dbName, col, toId, all, get, insert, update, updateAll, remove, count,
  getSetting, setSetting, hashPassword, checkPassword, newAdminPassword,
};
