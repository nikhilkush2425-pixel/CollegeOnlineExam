
const express = require("express");
const db = require("../db");

const router = express.Router();

// Verify Certificate
router.get("/verify/:certificateNo", async (req, res) => {
    try {
        const certificateNo = req.params.certificateNo.trim();

        // Certificate format: NEX-00001
        const match = certificateNo.match(/^NEX-(\d+)$/i);

        if (!match) {
            return res.status(400).json({
                success: false,
                message: "Invalid certificate number."
            });
        }

        const resultId = Number(match[1]);

        const [rows] = await db.query(`
            SELECT
                r.id,
                r.total_marks,
                r.obtained_marks,
                r.percentage,
                r.result_status,
                r.submitted_at,
                u.name AS student_name,
                s.roll_number,
                s.course,
                e.exam_name,
                e.subject
            FROM results r
            JOIN students s ON r.student_id = s.id
            JOIN users u ON s.user_id = u.id
            JOIN exams e ON r.exam_id = e.id
            WHERE r.id = ?
            AND LOWER(r.result_status) = 'pass'
        `, [resultId]);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Certificate not found or result is not eligible."
            });
        }

        res.json({
            success: true,
            message: "Certificate is valid!",
            data: {
                certificateNo: "NEX-" + String(rows[0].id).padStart(5, "0"),
                ...rows[0]
            }
        });

    } catch (error) {
        console.error("Certificate Verification Error:", error);

        res.status(500).json({
            success: false,
            message: "Certificate verification failed."
        });
    }
});

module.exports = router;
