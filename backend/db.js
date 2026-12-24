
const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    // Railway's private network is already encrypted, so fetching MySQL's key over it is safe.
    allowPublicKeyRetrieval: true,
    enableKeepAlive: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function testConnection() {
    try {
        const connection = await pool.getConnection();

        console.log("MySQL Database Connected Successfully!");

        connection.release();

    } catch (error) {
        console.error("Database Connection Failed:", error.message);
    }
}

testConnection();

module.exports = pool;
