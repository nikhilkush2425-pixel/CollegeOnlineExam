
// GET ALL EXAMS
// Admin: All exams
// Teacher: Own exams only
// Student: View available exams
const express = require("express");
const router = express.Router();
const db = require("../db");

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");
router.get(
    "/",
    verifyToken,
    allowRoles("admin", "teacher", "student"),
    async (req, res) => {

        try {

            let sql = "SELECT * FROM exams";
            let params = [];

            if (req.user.role === "teacher") {
                sql += " WHERE created_by_user_id = ?";
                params.push(req.user.id);
            }

            if (req.user.role === "student") {
                sql += " WHERE course = (SELECT course FROM students WHERE user_id = ?)";
                params.push(req.user.id);
            }

            sql += " ORDER BY id DESC";

            const [exams] = await db.query(sql, params);

            res.json({
                success: true,
                data: exams
            });

        } catch (error) {

            console.error("GET EXAMS ERROR:", error);

            res.status(500).json({
                success: false,
                message: "Failed to fetch examinations."
            });

        }
    }
);



// ADD EXAM

router.post(
    "/",
    verifyToken,
    allowRoles("admin", "teacher"),
    async (req, res) => {

        try {

            const {
                examName,
                subject,
                course,
                semester,
                examDate,
                duration,
                totalMarks,
                examStatus
            } = req.body;

            if (
                !examName || !subject || !course ||
                !semester || !examDate || !duration ||
                !totalMarks || !examStatus
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please fill all examination fields."
                });
            }

            const [result] = await db.query(
                `INSERT INTO exams
                (
                    exam_name,
                    subject,
                    course,
                    semester,
                    exam_date,
                    duration,
                    total_marks,
                    status,
                    created_by_user_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    examName,
                    subject,
                    course,
                    semester,
                    examDate,
                    Number(duration),
                    Number(totalMarks),
                    examStatus,
                    req.user.id
                ]
            );

            res.status(201).json({
                success: true,
                message: "Examination added successfully!",
                examId: result.insertId
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false,
                message: "Failed to add examination."
            });

        }
    }
);


// UPDATE EXAM

router.put(
    "/:id",
    verifyToken,
    allowRoles("admin", "teacher"),
    async (req, res) => {

        try {

            const examId = Number(req.params.id);

            if (!Number.isInteger(examId) || examId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid examination ID."
                });
            }

            const {
                examName,
                subject,
                course,
                semester,
                examDate,
                duration,
                totalMarks,
                examStatus
            } = req.body;

            if (
                !examName || !subject || !course ||
                !semester || !examDate || !duration ||
                !totalMarks || !examStatus
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please fill all examination fields."
                });
            }

            let sql = `
                UPDATE exams SET
                    exam_name = ?,
                    subject = ?,
                    course = ?,
                    semester = ?,
                    exam_date = ?,
                    duration = ?,
                    total_marks = ?,
                    status = ?
                WHERE id = ?
            `;

            let params = [
                examName,
                subject,
                course,
                semester,
                examDate,
                Number(duration),
                Number(totalMarks),
                examStatus,
                examId
            ];

            if (req.user.role === "teacher") {
                sql += " AND created_by_user_id = ?";
                params.push(req.user.id);
            }

            const [result] = await db.query(sql, params);

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Exam not found or you are not allowed to update it."
                });
            }

            res.json({
                success: true,
                message: "Examination updated successfully!"
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false,
                message: "Failed to update examination."
            });

        }
    }
);


// DELETE EXAM

router.delete(
    "/:id",
    verifyToken,
    allowRoles("admin", "teacher"),
    async (req, res) => {

        try {

            const examId = Number(req.params.id);

            if (!Number.isInteger(examId) || examId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid examination ID."
                });
            }

            let sql = "DELETE FROM exams WHERE id = ?";
            let params = [examId];

            if (req.user.role === "teacher") {
                sql += " AND created_by_user_id = ?";
                params.push(req.user.id);
            }

            const [result] = await db.query(sql, params);

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Exam not found or you are not allowed to delete it."
                });
            }

            res.json({
                success: true,
                message: "Examination deleted successfully!"
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false,
                message: "Failed to delete examination. It may contain questions or results."
            });

        }
    }
);

module.exports = router;
