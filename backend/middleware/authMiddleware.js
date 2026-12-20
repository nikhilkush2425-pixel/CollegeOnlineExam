
const jwt = require("jsonwebtoken");

// Verify Login Token
function verifyToken(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired login token."
        });

    }
}


// Check User Role
function allowRoles(...roles) {

    return (req, res, next) => {
        console.log("USER ROLE FROM TOKEN:", req.user?.role);
    console.log("ALLOWED ROLES:", roles);

        if (!req.user || !roles.includes(req.user.role)) {

            return res.status(403).json({
                success: false,
                message: "You are not authorized to perform this action."
            });

        }

        next();

    };

}


module.exports = {
    verifyToken,
    allowRoles
};
