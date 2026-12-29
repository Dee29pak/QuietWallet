import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Only send safe fields to the client. Never send passwordHash.
function toPublicUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        currency: user.currency,
        monthlyIncome: user.monthlyIncome,
    };
}


export async function register(req, res) {
    try {
        const {name, email, password, monthlyIncome} = req.body;

        if(!name || !email || !password) {
            return res.status(400).json({message: "Name, email and password are required"});
        }
        if(password.length < 8) {
            return res.status(400).json({message: "Password must be at least 8 characters"});
        }

        const existing = await User.findOne({email: email.toLowerCase().trim()});
        if(existing){
            return res.status(409).json({message: "Email is already registered"});
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const user = await User.create({name, email, passwordHash, monthlyIncome});

        res.status(201).json({user: toPublicUser(user)});
    } catch (err) {
        console.error("Register error: ", err.message);
        res.status(500).json({message: "Something went wrong"});
    }
}


export async function login(req, res) {
    try {
        const {email, password} = req.body;

        if(!email || !password) {
            return res.status(400).json({message: "Email and password are required"});
        }

        const user = await User.findOne({email: email.toLowerCase().trim()});
        const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));

        if(!passwordOk) {
            return res.status(401).json({message: "Invalid email or password"});
        }

        const token = jwt.sign({id: user._id}, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || "7d",
        });

        res.json({token, user: toPublicUser(user)});
    } catch (err) {
        console.error("Login error: ", err.message);
        res.status(500).json({message: "Something went wrong"});
    }
}

// Returns the logged-in user. Only reachable through the auth middleware.
export function me(req, res) {
    res.json({user: toPublicUser(req.user)});
}