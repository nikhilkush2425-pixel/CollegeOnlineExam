
const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

// Mobile Menu
menuToggle.addEventListener("click", function () {
    const isOpen = navMenu.classList.toggle("active");
    menuToggle.textContent = isOpen ? "✕" : "☰";
    menuToggle.setAttribute("aria-expanded", isOpen);
});

// Mobile menu links
document.querySelectorAll("#navMenu a").forEach(function(link) {
    link.addEventListener("click", function() {
        navMenu.classList.remove("active");
        menuToggle.textContent = "☰";
        menuToggle.setAttribute("aria-expanded", "false");
    });
});

// Student Login
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("studentId").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");
    const loginButton = loginForm.querySelector("button");

    if (!email || !password) {
        message.style.color = "red";
        message.textContent = "Please enter email and password.";
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    message.style.color = "#1746a2";
    message.textContent = "Please wait...";

    try {

        const response = await fetch(
            "https://collegeonlineexam-production-008c5880.up.railway.app/api/auth/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password,
                    role: "student"
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Login failed!");
        }

        if (!data.user || !data.profile || !data.token) {
            throw new Error("Student details or login token missing!");
        }

        // Save Student Information
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("studentProfile", JSON.stringify(data.profile));
        localStorage.setItem("studentId", data.profile.id);
        localStorage.setItem("userName", data.user.name);
        localStorage.setItem("studentToken", data.token);

        // Remove old login data
        localStorage.removeItem("adminToken");
        localStorage.removeItem("teacherToken");

        message.style.color = "green";
        message.textContent = "Login successful! Opening dashboard...";

        setTimeout(function() {
            window.location.href = "student-dashboard.html";
        }, 1000);

    } catch (error) {

        console.error("Student Login Error:", error);

        message.style.color = "red";
        message.textContent = error.message;

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login Now";

    }
});
