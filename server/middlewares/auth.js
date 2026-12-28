const jwt = require("jsonwebtoken");
const { Staff } = require("../modules/index.model");
require("dotenv").config();

const auth = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    if (!token) {
        return res.status(401).json({ message: "Access token is required" });
    }

    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, async (err, user) => {
        if (err) {
            return res
                .status(403)
                .json({ message: "Invalid or expired token" });
        }
        const existingUser = await Staff.findById(user.id).lean();
        req.user = user;
        next();
    });
};

module.exports = auth;
