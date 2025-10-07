const mysql = require("mysql2/promise");

// 创建连接池
const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "123456",
  database: "test", // 数据库名
});

// 封装 query 函数
async function query(sql, params) {
  const [results] = await pool.execute(sql, params);
  return results;
}

module.exports = { query };
