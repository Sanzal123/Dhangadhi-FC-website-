const path = require('node:path');
const crypto = require('node:crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

const connectionOptions = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'dhangadhi_fc',
  charset: 'utf8mb4',
};

let db;

async function initializeSchema() {
  const admin = await mysql.createConnection({
    host: connectionOptions.host,
    port: connectionOptions.port,
    user: connectionOptions.user,
    password: connectionOptions.password,
  });
  await admin.query(
    'CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
    [connectionOptions.database]
  );
  await admin.end();

  db = await mysql.createPool({ ...connectionOptions, waitForConnections: true, connectionLimit: 10 });
  await db.query(`
    CREATE TABLE IF NOT EXISTS settings (
      \`key\` VARCHAR(191) PRIMARY KEY, value TEXT NOT NULL
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS news (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, title TEXT NOT NULL, category VARCHAR(191) NOT NULL,
      summary TEXT, body TEXT, date VARCHAR(191), image TEXT
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, name TEXT NOT NULL, number INTEGER,
      position VARCHAR(191) NOT NULL, nickname TEXT, bio TEXT, appearances INTEGER DEFAULT 0,
      goals INTEGER DEFAULT 0, assists INTEGER DEFAULT 0, featured INTEGER DEFAULT 0, image TEXT
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, role VARCHAR(191) NOT NULL, name TEXT NOT NULL, bio TEXT, image TEXT
    )
  `);
  const [staffBioColumn] = await db.query("SHOW COLUMNS FROM staff LIKE 'bio'");
  if (!staffBioColumn.length) await db.query('ALTER TABLE staff ADD COLUMN bio TEXT');
  const [staffImageColumn] = await db.query("SHOW COLUMNS FROM staff LIKE 'image'");
  if (!staffImageColumn.length) await db.query('ALTER TABLE staff ADD COLUMN image TEXT');
  await db.query(`
    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, opponent TEXT NOT NULL, stage TEXT, home_away VARCHAR(191) NOT NULL,
      kickoff TEXT, venue TEXT, status VARCHAR(191) NOT NULL, our_score INTEGER, their_score INTEGER, report TEXT
    )
  `);
  const [matchStageColumn] = await db.query("SHOW COLUMNS FROM matches LIKE 'stage'");
  if (!matchStageColumn.length) await db.query('ALTER TABLE matches ADD COLUMN stage TEXT');
  await db.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, name TEXT NOT NULL, price INTEGER NOT NULL,
      custom_price INTEGER, sizes TEXT, stock INTEGER DEFAULT 0, description TEXT, image TEXT
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS sponsors (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, name TEXT NOT NULL, link TEXT, sort INTEGER DEFAULT 0, image TEXT
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, quote TEXT NOT NULL, name TEXT, town TEXT, approved INTEGER DEFAULT 0
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS subscribers (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, email VARCHAR(191) NOT NULL UNIQUE,
      created TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, name TEXT, email TEXT, topic TEXT, message TEXT,
      created TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, name VARCHAR(80) NOT NULL,
      email VARCHAR(191) NOT NULL UNIQUE, phone VARCHAR(30) NOT NULL DEFAULT '',
      password_hash VARCHAR(191) NOT NULL, email_verified TINYINT NOT NULL DEFAULT 1,
      verification_token_hash CHAR(64) NULL, verification_expires DATETIME NULL,
      verification_sent_at DATETIME NULL, created TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const [emailVerifiedColumn] = await db.query("SHOW COLUMNS FROM users LIKE 'email_verified'");
  if (!emailVerifiedColumn.length) await db.query('ALTER TABLE users ADD COLUMN email_verified TINYINT NOT NULL DEFAULT 1');
  const [verificationHashColumn] = await db.query("SHOW COLUMNS FROM users LIKE 'verification_token_hash'");
  if (!verificationHashColumn.length) await db.query('ALTER TABLE users ADD COLUMN verification_token_hash CHAR(64) NULL');
  const [verificationExpiryColumn] = await db.query("SHOW COLUMNS FROM users LIKE 'verification_expires'");
  if (!verificationExpiryColumn.length) await db.query('ALTER TABLE users ADD COLUMN verification_expires DATETIME NULL');
  const [verificationSentColumn] = await db.query("SHOW COLUMNS FROM users LIKE 'verification_sent_at'");
  if (!verificationSentColumn.length) await db.query('ALTER TABLE users ADD COLUMN verification_sent_at DATETIME NULL');
  const [verificationHashIndex] = await db.query("SHOW INDEX FROM users WHERE Key_name = 'users_verification_token_idx'");
  if (!verificationHashIndex.length) await db.query('CREATE INDEX users_verification_token_idx ON users (verification_token_hash)');
  await db.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTO_INCREMENT, name TEXT, phone TEXT, address TEXT, items TEXT,
      total INTEGER, status VARCHAR(191) DEFAULT 'new', user_id INTEGER NULL,
      created TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const [orderUserIdColumn] = await db.query("SHOW COLUMNS FROM orders LIKE 'user_id'");
  if (!orderUserIdColumn.length) await db.query('ALTER TABLE orders ADD COLUMN user_id INTEGER NULL');
  const [orderUserIdIndex] = await db.query("SHOW INDEX FROM orders WHERE Key_name = 'orders_user_id_idx'");
  if (!orderUserIdIndex.length) await db.query('CREATE INDEX orders_user_id_idx ON orders (user_id)');
}

async function initDb() {
  await initializeSchema();
}

async function all(sql, ...params) {
  const [rows] = await db.query(sql, params);
  return rows;
}
async function get(sql, ...params) {
  const [rows] = await db.query(sql, params);
  return rows[0];
}
async function run(sql, ...params) {
  const [result] = await db.query(sql, params);
  return { changes: result.affectedRows, insertId: result.insertId };
}
async function insert(table, row) {
  const keys = Object.keys(row);
  const result = await run(
    `INSERT INTO ${table} (${keys.map((key) => `\`${key}\``).join(',')}) VALUES (${keys.map(() => '?').join(',')})`,
    ...Object.values(row)
  );
  return result;
}
async function getSetting(key) {
  return (await get('SELECT `value` FROM settings WHERE `key` = ?', key))?.value;
}
async function setSetting(key, value) {
  return run('INSERT INTO settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)', key, value);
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
  getPool: () => db, initDb, all, get, run, insert, getSetting, setSetting,
  hashPassword, checkPassword, newAdminPassword,
};
