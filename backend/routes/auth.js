
const jwt = require("jsonwebtoken");
const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../db");

const router = express.Router();

// ===============================
// TEST AUTHENTICATION API
// ===============================
router.get("/test", (req, res) => {
    res.json({
        success: true,
        message: "Authentication Route Working!"
    });
});

// ===============================
// REGISTER API
// ===============================
router.post("/register", async (req, res) => {
    const {
        name,
        email,
        password,
        role,
        roll_number,
        course,
        semester,
        mobile,
        teacher_id,
        department,
        subject
    } = req.body;

    if (!name || !email || !password || !role) {
        return res.status(400).json({
            success: false,
            message: "All basic fields are required"
        });
    }

    if (!["student", "teacher"].includes(role)) {
        return res.status(400).json({
            success: false,
            message: "Only student and teacher registration is allowed"
        });
    }

    if (password.length < 6) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 6 characters"
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const hashedPassword = await bcrypt.hash(password, 10);

        const [userResult] = await connection.query(
            `INSERT INTO users (name, email, password, role)
             VALUES (?, ?, ?, ?)`,
            [name, email, hashedPassword, role]
        );

        const userId = userResult.insertId;

        if (role === "student") {
            if (!roll_number || !course || !semester || !mobile) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Student details are required"
                });
            }

            await connection.query(
                `INSERT INTO students
                (user_id, roll_number, course, semester, mobile)
                VALUES (?, ?, ?, ?, ?)`,
                [userId, roll_number, course, semester, mobile]
            );
        }

        if (role === "teacher") {
            if (!teacher_id || !department || !subject) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Teacher details are required"
                });
            }

            await connection.query(
                `INSERT INTO teachers
                (user_id, teacher_id, department, subject)
                VALUES (?, ?, ?, ?)`,
                [userId, teacher_id, department, subject]
            );
        }

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Registration successful!",
            user: {
                id: userId,
                name,
                email,
                role
            }
        });

    } catch (error) {
        await connection.rollback();

        console.error("REGISTER ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });

    } finally {
        connection.release();
    }
});

// ===============================
// LOGIN API - JWT TOKEN
// ===============================
router.post("/login", async (req, res) => {
    console.log("LOGIN REQUEST RECEIVED");

    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return res.status(400).json({
            success: false,
            message: "Email, password and role are required"
        });
    }

    try {
        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error"
            });
        }

        const [users] = await db.query(
            "SELECT * FROM users WHERE email = ? AND role = ?",
            [email, role]
        );

        if (users.length === 0) {
    console.log("ADMIN DEBUG: USER NOT FOUND FOR EMAIL AND ROLE");

    return res.status(401).json({
        success: false,
        message: "Invalid email, password or role"
    });
}

console.log("ADMIN DEBUG: USER FOUND");

        const user = users[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );
        console.log("ADMIN DEBUG: PASSWORD MATCH:", passwordMatch);
        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email, password or role"
            });
        }

        let profile = null;

        if (role === "student") {
            const [rows] = await db.query(
                "SELECT * FROM students WHERE user_id = ?",
                [user.id]
            );

            profile = rows[0] || null;
        }

        if (role === "teacher") {
            const [rows] = await db.query(
                "SELECT * FROM teachers WHERE user_id = ?",
                [user.id]
            );

            profile = rows[0] || null;
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        console.log("TOKEN GENERATED:", Boolean(token));
        console.log("RESPONSE WILL SEND TOKEN:", Boolean(token));

        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            profile: profile
        });

    } catch (error) {
        console.error("LOGIN ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

module.exports = router;
