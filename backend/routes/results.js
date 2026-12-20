
const express = require("express");
const router = express.Router();
const db = require("../db");
const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

// Save student exam result

router.post(
    "/",
    verifyToken,
    allowRoles("student"),
    async (req, res) => {
        try {
            const { examId, answers } = req.body;

            if (!Number.isInteger(Number(examId)) ||
                Number(examId) <= 0 ||
                !Array.isArray(answers)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid exam submission."
                });
            }

            // Get logged-in student's database ID
            const [students] = await db.execute(
                "SELECT id FROM students WHERE user_id = ?",
                [req.user.id]
            );

            if (students.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Student profile not found."
                });
            }

            const studentDbId = students[0].id;

            // Get correct answers directly from database
            const [questions] = await db.execute(
                `SELECT id, correct_answer, marks
                 FROM questions
                 WHERE exam_id = ?`,
                [Number(examId)]
            );

            if (questions.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "No questions found for this exam."
                });
            }

            const answerMap = new Map();

            for (const item of answers) {
                const questionId = Number(item.questionId);
                const selectedOption = item.selectedOption;

                if (
                    !Number.isInteger(questionId) ||
                    (selectedOption !== null &&
                     ![0, 1, 2, 3].includes(selectedOption)) ||
                    answerMap.has(questionId)
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid answer data."
                    });
                }

                answerMap.set(questionId, selectedOption);
            }

            const optionLetters = ["A", "B", "C", "D"];

            let correct = 0;
            let wrong = 0;
            let unanswered = 0;
            let totalMarks = 0;
            let obtainedMarks = 0;

            for (const question of questions) {
                const marks = Number(question.marks) || 1;
                totalMarks += marks;

                const selected = answerMap.get(question.id);

                if (selected === undefined || selected === null) {
                    unanswered++;
                    continue;
                }

                if (
                    optionLetters[selected] ===
                    String(question.correct_answer).trim().toUpperCase()
                ) {
                    correct++;
                    obtainedMarks += marks;
                } else {
                    wrong++;
                }
            }

            const percentage = totalMarks > 0
                ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2))
                : 0;

            const resultStatus = percentage >= 40 ? "Pass" : "Fail";

            const [saved] = await db.execute(
                `INSERT INTO results
                (student_id, exam_id, total_marks, obtained_marks,
                 percentage, result_status)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    studentDbId,
                    Number(examId),
                    totalMarks,
                    obtainedMarks,
                    percentage,
                    resultStatus
                ]
            );

            res.status(201).json({
                success: true,
                message: "Exam result checked and saved successfully!",
                resultId: saved.insertId,
                totalMarks,
                obtainedMarks,
                percentage,
                resultStatus,
                correct,
                wrong,
                unanswered
            });

        } catch (error) {
            console.error("Save Result Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to check and save exam result."
            });
        }
    }
);


// Get all exam results for Admin

router.get("/", verifyToken, allowRoles("admin", "student"), async (req, res) => {
    try {
        let query = `
            SELECT
                r.id,
                r.student_id,
                r.exam_id,
                r.total_marks,
                r.obtained_marks,
                r.percentage,
                r.result_status,
                r.submitted_at,
                u.name AS student_name,
                s.roll_number,
                e.exam_name,
                e.subject
            FROM results r
            JOIN students s ON r.student_id = s.id
            JOIN users u ON s.user_id = u.id
            JOIN exams e ON r.exam_id = e.id
        `;

        let params = [];

        if (req.user.role === "student") {
            query += " WHERE s.user_id = ?";
            params.push(req.user.id);
        }

        query += " ORDER BY r.submitted_at DESC";

        const [results] = await db.execute(query, params);

        res.json({
            success: true,
            data: results
        });

    } catch (error) {
        console.error("Fetch Results Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch exam results."
        });
    }
});

module.exports = router;
