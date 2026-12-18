const fs = require('fs');
const path = require('path');
const mysql = require('../backend/node_modules/mysql2/promise');

async function main() {
  const mysqlUrl = process.argv[2] || process.env.MYSQL_PUBLIC_URL;
  const sqlFile = process.argv[3] || path.join(__dirname, '../backend/database/railway_fresh_schema.sql');

  if (!mysqlUrl) {
    console.error('❌ Thiếu MYSQL_PUBLIC_URL!');
    console.error('Cách dùng: node scripts/import_railway_sql.js "mysql://root:PASS@HOST:PORT/railway"');
    process.exit(1);
  }

  const sql = fs.readFileSync(sqlFile, 'utf8');
  console.log(`⏳ Đang kết nối Railway MySQL và import ${path.basename(sqlFile)}...`);

  const connection = await mysql.createConnection({
    uri: mysqlUrl,
    multipleStatements: true
  });

  try {
    await connection.query(sql);
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`✅ Import thành công! Tổng số bảng hiện có: ${tables.length}`);
    console.log(tables.map((row) => ' - ' + Object.values(row)[0]).join('\n'));
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('❌ Lỗi import SQL:', err.message);
  process.exit(1);
});
