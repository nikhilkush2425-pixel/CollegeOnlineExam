
const express = require("express");
const db = require("../db");

const router = express.Router();

// Get All Students
router.get("/", async (req, res) => {
    try {
        const [students] = await db.query(`
            SELECT
                s.id,
                s.user_id,
                s.roll_number,
                s.course,
                s.semester,
                s.mobile,
                u.name AS name,
                'Active' AS status
            FROM students s
            JOIN users u ON s.user_id = u.id
            ORDER BY s.id DESC
        `);

        res.json({
            success: true,
            message: "Students fetched successfully!",
            data: students
        });

    } catch (error) {
        console.error("Students API Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch students",
            error: error.message
        });
    }
});

module.exports = router;
