// One-time copy of your old MySQL data into MongoDB. Run it once with: npm run migrate
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const { initDb, getClient, getDbName, col } = require('./db');

const TABLES = ['news', 'players', 'staff', 'matches', 'products', 'sponsors', 'quotes', 'subscribers', 'messages', 'users', 'orders'];

async function main() {
  await initDb();
  const mongo = getClient().db(getDbName());
  for (const table of [...TABLES, 'settings']) {
    if (await col(table).countDocuments() > 0) {
      throw new Error(`MongoDB already has data in "${table}". Nothing was copied, to protect it.`);
    }
  }

  const sql = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'dhangadhi_fc',
  });

  for (const table of [...TABLES, 'settings']) {
    let rows;
    try {
      [rows] = await sql.query(`SELECT * FROM \`${table}\``);
    } catch (error) {
      console.log(`${table}: skipped (${error.code})`);
      continue;
    }
    if (rows.length) await col(table).insertMany(rows.map((row) => ({ ...row })));
    if (table !== 'settings' && rows.length) {
      await mongo.collection('counters').updateOne(
        { _id: table }, { $set: { seq: Math.max(...rows.map((row) => row.id)) } }, { upsert: true }
      );
    }
    console.log(`${table}: copied ${rows.length}`);
  }
  await sql.end();
  console.log('\nDone. Your uploaded images stay in public/uploads and keep working.');
}

main().then(() => process.exit(0)).catch((error) => {
  console.error('\nMigration stopped:', error.message);
  process.exit(1);
});
