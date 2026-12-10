import express from "express";

import User from "../db/models/User.js";

import * as jwt from "../services/jwt.js";

// TODO (do not remove): Uncomment your chosen auth service class

// Google auth unimplemented (skipped enhancement)

import * as auth from "../services/auth/bcrypt.js";
const service = "bcrypt";

// import * as auth from "../services/auth/google.js"; const service = 'google';

export const Auth = {

    ...auth,

    service,

    // auth(currentCredentials, inputCredentials)
    async unique(email) {
        return typeof email === "string" &&
            !!email.trim() &&
            !(await User.exists({
                "credentials.email": email.trim().toLowerCase()
            }));
    }

};

export function requireAuth(req, res, next) {

    const authorization = req.headers.authorization ?? "";

    const match = /^Bearer (\S+)$/.exec(authorization);

    if (match === null)
        return res.status(400).json({
            error: "Missing authorization"
        });

    try {

        const payload = jwt.verifyToken(match[1]);

        req.auth = {
            userId: payload.userId
        };

        next();

    } catch (error) {

        // if (jwt.isExpiredErr(error)) {
        //     // remove stored token in mongo
        // }

        console.error("JWT verification failed:", error);

        return res.status(403).json({
            error: "Invalid or expired token"
        });

    }

}

const authRouter = express.Router(); // auth/

// --- ROUTES ---

authRouter.post("/register", async (req, res, next) => {

    const { email, password, username, pronouns } = req.body ?? {};

    const valid = Auth.valid(email, password);

    const unique = valid && await Auth.unique(email);

    if (!valid || !unique)
        return res.status(400).json({
            msg: "Invalid email or password"
        });

    // The User model automatically creates the user's personal schedule.
    // There is no need to create another schedule here.
    await User.create({

        username: username,

        pronouns: pronouns,

        credentials: {
            ...(await Auth.make(email, password))
        }

    });

    return res.status(201).json({
        msg: "Success"
    });

});

authRouter.post("/login", async (req, res, next) => {

    const { email, password } = req.body ?? {};

    if (!Auth.valid(email, password))
        return res.status(400).json({
            msg: "Invalid email or password"
        });

    const user = await User
        .findOne({
            "credentials.email": email.trim().toLowerCase()
        })
        .select("+credentials.password")
        .lean();

    // Same message for both cases so attackers can't tell which emails exist
    if (!user || !await Auth.auth(user.credentials, { email, password }))
        return res.status(401).json({
            msg: "Invalid email or password"
        });

    return res.status(200).json({

        token: jwt.makeToken(user),

        user: {
            id: user._id,
            username: user.username
        },

    });

});

// get stored token

// router.get("/me", requireAuth, async (req, res) => {

//     const user = await User.findById(req.userId);

//     if (!user) return res.status(404).json({ msg: "User not found" });

//     res.json({ user: publicUser(user) });

// });

// --- HELPERS ---

// hide user secrets
function publicUser(user) {

    return {

        id: user._id,

        credentials: {
            email: user.credentials.email
        }

    };

};

export function printUser(user) {

    return `user: user.username({user.credentials.email})`;

}

// --- EOF ---

export default authRouter;
