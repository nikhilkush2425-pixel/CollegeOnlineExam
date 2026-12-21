
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

// Home API
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "College Online Examination Backend is Running!"
    });
});

// Database Test API
app.get("/api/database-test", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT 1 AS database_connected");

        res.json({
            success: true,
            message: "MySQL Database Connected Successfully!",
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Database Connection Failed",
            error: error.message
        });
    }
});

// Authentication Routes
const authRoutes = require("./routes/auth");

app.use("/api/auth", (req, res, next) => {
    console.log("AUTH REQUEST:", req.method, req.originalUrl);

    const originalJson = res.json.bind(res);

    res.json = function(data) {
        console.log("AUTH RESPONSE KEYS:", Object.keys(data || {}));
        console.log("AUTH RESPONSE HAS TOKEN:", !!data?.token);

        return originalJson(data);
    };

    next();
});

app.use("/api/auth", authRoutes);
app.use("/api/exams", require("./routes/exams"));
app.use("/api/questions", require("./routes/questions"));
console.log("AUTH ROUTES LOADED SUCCESSFULLY");
app.use("/api/results", require("./routes/results"));
app.use("/api/students", require("./routes/students"));
app.use("/api/certificate", require("./routes/certificate"));
// Direct Route Test
app.get("/test-server", (req, res) => {
    res.json({
        success: true,
        message: "Server Route Working!"
    });
});
// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Backend Server running at http://localhost:${PORT}`);
});
