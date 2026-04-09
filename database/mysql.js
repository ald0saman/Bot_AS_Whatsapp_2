require('dotenv').config();
const mysql = require("mysql2");

const db = mysql.createConnection({
    host: process.env.MYSQL_HOSTNAME,
    user: process.env.MYSQL_USERNAME,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE
});

db.connect((err) => {
    if (err) {
        console.log("❌ Database gagal terhubung:", err);
        return;
    }
    console.log("✅ Database MySQL terhubung");
});

module.exports = db;