import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
    // The client sends:  Authorization: Bearer <token>
    const header = req.headers.authorization || "";
    const [schema, token] = header.split(" ");

    if(schema !== "Bearer" || !token) {
        return res.status(401).json({message: "Not authorized, token missing"});
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(payload.id).select("-passwordHash");
        if(!user) {
            return res.status(401).json({message: "User no longer exists"});
        }

        req.user = user;  //later code can read req.user
        next();
    } catch (err) {
        return res.status(401).json({message: "Invalid or expired token"});
    }
}