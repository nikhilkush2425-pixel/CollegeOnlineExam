
const express = require("express");
const router = express.Router();
const db = require("../db");

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");


// GET QUESTIONS
// Admin: All questions
// Teacher: Only own questions


router.get(
    "/",
    verifyToken,
    allowRoles("admin", "teacher", "student"),
    async (req, res) => {

        try {

            let sql = `
                SELECT
                    q.id,
                    e.subject,
                    q.question,
                    q.option_a,
                    q.option_b,
                    q.option_c,
                    q.option_d,
                    q.marks
            `;

            // Correct answer केवल Admin और Teacher को
            if (req.user.role !== "student") {
                sql = sql.replace(
                    "q.marks",
                    "q.marks, q.correct_answer"
                );
            }

            sql += `
                FROM questions q
                JOIN exams e ON q.exam_id = e.id
            `;

            let params = [];

            if (req.user.role === "teacher") {
                sql += " WHERE q.created_by_user_id = ?";
                params.push(req.user.id);
            }

            sql += " ORDER BY q.id DESC";

            const [questions] = await db.query(sql, params);

            res.json({
                success: true,
                data: questions
            });

        } catch (error) {

            console.error("Fetch Questions Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to fetch questions."
            });
        }
    }
);



// ADD QUESTION

router.post(
    "/",
    verifyToken,
    allowRoles("admin", "teacher"),
    async (req, res) => {

        try {

            const {
                subject,
                question,
                optionA,
                optionB,
                optionC,
                optionD,
                correctAnswer,
                marks
            } = req.body;

            if (
                !subject || !question ||
                !optionA || !optionB ||
                !optionC || !optionD ||
                !["A", "B", "C", "D"].includes(correctAnswer) ||
                !Number.isInteger(Number(marks)) ||
                Number(marks) < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide valid question details."
                });
            }

            let examSQL = `
                SELECT id FROM exams
                WHERE LOWER(TRIM(subject)) = LOWER(TRIM(?))
            `;

            let examParams = [subject];

            if (req.user.role === "teacher") {
                examSQL += " AND created_by_user_id = ?";
                examParams.push(req.user.id);
            }

            examSQL += " ORDER BY id DESC LIMIT 1";

            const [exams] = await db.query(examSQL, examParams);

            if (exams.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "No examination found for this subject that you are allowed to use."
                });
            }

            await db.query(
                `INSERT INTO questions
                (
                    exam_id,
                    question,
                    option_a,
                    option_b,
                    option_c,
                    option_d,
                    correct_answer,
                    marks,
                    created_by_user_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    exams[0].id,
                    question,
                    optionA,
                    optionB,
                    optionC,
                    optionD,
                    correctAnswer,
                    Number(marks),
                    req.user.id
                ]
            );

            res.status(201).json({
                success: true,
                message: "Question added successfully!"
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false,
                message: "Failed to add question."
            });

        }
    }
);


// UPDATE QUESTION
// Admin can update all.
// Teacher can update only own questions.

router.put(
    "/:id",
    verifyToken,
    allowRoles("admin", "teacher"),
    async (req, res) => {

        try {

            const questionId = Number(req.params.id);

            if (!Number.isInteger(questionId) || questionId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid question ID."
                });
            }

            const {
                subject,
                question,
                optionA,
                optionB,
                optionC,
                optionD,
                correctAnswer,
                marks
            } = req.body;

            if (
                !subject || !question ||
                !optionA || !optionB ||
                !optionC || !optionD ||
                !["A", "B", "C", "D"].includes(correctAnswer) ||
                !Number.isInteger(Number(marks)) ||
                Number(marks) < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide valid question details."
                });
            }

            const [existing] = await db.query(
                "SELECT id, created_by_user_id FROM questions WHERE id = ?",
                [questionId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Question not found."
                });
            }

            if (
                req.user.role === "teacher" &&
                existing[0].created_by_user_id !== req.user.id
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You can edit only your own questions."
                });
            }

            let examSQL = `
                SELECT id FROM exams
                WHERE LOWER(TRIM(subject)) = LOWER(TRIM(?))
            `;

            let examParams = [subject];

            if (req.user.role === "teacher") {
                examSQL += " AND created_by_user_id = ?";
                examParams.push(req.user.id);
            }

            examSQL += " ORDER BY id DESC LIMIT 1";

            const [exams] = await db.query(examSQL, examParams);

            if (exams.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "No permitted examination found for this subject."
                });
            }

            await db.query(
                `UPDATE questions SET
                    exam_id = ?,
                    question = ?,
                    option_a = ?,
                    option_b = ?,
                    option_c = ?,
                    option_d = ?,
                    correct_answer = ?,
                    marks = ?
                WHERE id = ?`,
                [
                    exams[0].id,
                    question,
                    optionA,
                    optionB,
                    optionC,
                    optionD,
                    correctAnswer,
                    Number(marks),
                    questionId
                ]
            );

            res.json({
                success: true,
                message: "Question updated successfully!"
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false,
                message: "Failed to update question."
            });

        }
    }
);


// DELETE QUESTION
// Admin can delete all.
// Teacher can delete only own questions.

router.delete(
    "/:id",
    verifyToken,
    allowRoles("admin", "teacher"),
    async (req, res) => {

        try {

            const questionId = Number(req.params.id);

            if (!Number.isInteger(questionId) || questionId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid question ID."
                });
            }

            let sql = "DELETE FROM questions WHERE id = ?";
            let params = [questionId];

            if (req.user.role === "teacher") {
                sql += " AND created_by_user_id = ?";
                params.push(req.user.id);
            }

            const [result] = await db.query(sql, params);

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Question not found or you are not allowed to delete it."
                });
            }

            res.json({
                success: true,
                message: "Question deleted successfully!"
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false,
                message: "Failed to delete question."
            });

        }
    }
);

module.exports = router;
