import express from "express";
import { requireAuth, Auth } from "./auth.js";
import User from "../db/models/User.js";
import Group from "../db/models/Group.js";
import Schedule from "../db/models/Schedule.js";
import { updatePing } from "../api.js";

const userRouter = express.Router(); // user/
userRouter.use(requireAuth);

// --- ROUTES ---
// Error handling is covered by the global next() handler
// Users are created through /auth/register

userRouter.get("/search", async (req, res) => {
    const { username } = req.query;

    // Require a search term.
    if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({
            msg: "Username search term is required"
        });
    }

    // Search for partial username matches, excluding the current user.
    const users = await User.find({
        username: {
            $regex: username.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            $options: "i"
        },
        _id: { $ne: req.auth.userId }
    })
    .select("_id username pronouns")
    .limit(20)
    .lean();

    return res.status(200).json({ users });
});

userRouter.get("/me", async (req, res, next) => {
    const user = await User
        .findById(req.auth.userId)
        .lean();
    if (!user) return res.status(404).json({ error: "user not found" });

    return res.status(200).json({ user: user });
});

userRouter.patch("/me/edit", async (req, res, next) => {
    const { username, pronouns } = req.body ?? {};
    if (!username && !pronouns ) // skip no change
        return res.status(400).json({ msg: "Missing edit fields" });

    const user = await User
        .findById(req.auth.userId)
        .select("username pronouns groups")
        .populate({
            path: "groups",
            select: "members" });
    if (!user) return res.status(404).json({ msg: "User not found" });

    user.username = username ?? user.username;
    user.pronouns = pronouns ?? user.pronouns;
    await user.save();

    const groups = await Group.find({ members: user._id }).select("members").lean();
    if (groups && groups.length>0) updatePing(req.app.get("io"), "user:updated", groups, user._id);

    return res.status(200).json({ msg: "Success" });
});

userRouter.patch("/me/change-credentials", async (req, res, next) => {
    // expecting new credentials to be confirmed (typed again) in frontend
    const { email, newEmail, password, newPassword } = req.body ?? {};
    const user = await User
        .findById(req.auth.userId)
        .select("+credentials.password");

    if (!Auth.valid(email, password))
        return res.status(400).json({ msg: "Invalid email or password" });
    else if (!await Auth.auth(user.credentials, {email, password}))
        return res.status(401).json({ msg: "Incorrect email or password" });
    else if ((newEmail && (!Auth.validEmail(newEmail) || !await Auth.unique(newEmail)))
            || (newPassword && !Auth.validPassword(newPassword)))
        return res.status(400).json({ msg: "Invalid new email or password" })

    const creds = await Auth.make(newEmail ?? email, newPassword ?? password);
    user.credentials = {
        // token: null, // remove saved token
        email: creds.email,
        password: creds.password
    };
    await user.save();

    if (newEmail) {
        const groups = await Group.find({ members: user._id }).select("members").lean();
        if (groups)
            updatePing(req.app.get("io"), "user:updated", groups, user._id);
    }

    return res.status(200).json({ msg: "Success" });
    // Current token must be cleared in frontend
});

userRouter.delete("/me/delete", async (req, res, next) => {
    const { email, password } = req.body ?? {};

    if (!Auth.valid(email, password))
        return res.status(400).json({ msg: "Invalid email or password" });

    const user = await User
        .findById(req.auth.userId)
        .select("+credentials.password")
        .populate({
            path: "groups",
            select: "members" });
    if (!user)
        return res.status(404).json({ error: "user not found" });

    // verify with credentials
    if (!await Auth.auth(user.credentials, {email, password}))
        return res.status(401).json({ msg: "Incorrect email or password" });

    // save id lists for after-deletion updates
    const groups = [...user.groups];
    const schedule = user.schedules;
    const userId = req.auth.userId;

    await user.deleteOne();
    if (schedule) await Schedule.findByIdAndDelete(schedule);

    if (groups.length>0) {
        for (const group of groups) {
            group.members.pull(userId);
            await group.save();
        }
        updatePing(req.app.get("io"), "user:updated", groups.map(g=>g.toObject()), userId);
    }

    return res.sendStatus(204);
    // Current token must be cleared in frontend
});


userRouter.get("/:userId", async (req, res, next) => {
    const { userId } = req.params ?? {};

    // get another user's data & schedule
    let user = await User.findById(userId)
        .select("-groups")
        .populate({
            path: "schedules",
            select: "events",
            populate: {
                path: "events",
                select: "start end" }})
        .lean();
    if (!user)
        return res.status(404).json({ error: "user not found" });

    return res.status(200).json({ user });
});

// --- EOF ---

export default userRouter;
