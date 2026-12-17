
import express from "express";
import mongoose from "mongoose";

import Schedule from "../db/models/Schedule.js";
import User from "../db/models/User.js";
import Group from "../db/models/Group.js";

import { requireAuth } from "./auth.js";

const scheduleRouter = express.Router({ mergeParams: true });

// /user/:userId/schedule
// /group/:groupId/schedule

scheduleRouter.use(requireAuth);

function pingParents(req, userIds) {
    notifyUsers(req.app.get("io"), userIds.map(String), "schedule:changed", {});
}

// --- helper functions ---

async function getScheduleOwner(req, res) {
    const { userId, groupId } = req.params ?? {};

    if ((!userId && !groupId) || (userId && groupId)) {
        res.status(400).json({
            msg: "Invalid schedule owner"
        });
        return null;
    }

    if (userId) {
        if (userId==="me") {
            const me = await User.findById(req.auth.userId)
                .lean();
            if (!me) {
                res.status(404).json({msg: "User not found"});
                return null;
            }
            return {
                collection: "User",
                owner: me,
                scheduleId: me.schedules
            };
        }
        if (!mongoose.isValidObjectId(userId)) {
            res.status(400).json({
                msg: "Invalid user id"
            });
            return null;
        }

        if (userId !== req.auth.userId) {
            res.status(403).json({
                msg: "You cannot access this user's schedule"
            });
            return null;
        }

        const user = await User.findById(userId);

        if (!user) {
            res.status(404).json({
                msg: "User not found"
            });
            return null;
        }

        return {
            collection: "User",
            owner: user,
            scheduleId: user.schedules
        };
    }

    if (!mongoose.isValidObjectId(groupId)) {
        res.status(400).json({
            msg: "Invalid group id"
        });
        return null;
    }

    const group = await Group.findById(groupId);

    if (!group) {
        res.status(404).json({
            msg: "Group not found"
        });
        return null;
    }

    const isMember = group.members.some(
        member => member.toString() === req.auth.userId
    );

    if (!isMember) {
        res.status(403).json({
            msg: "You are not a member of this group"
        });
        return null;
    }

    return {
        collection: "Group",
        owner: group,
        scheduleId: group.schedules
    };
}

// --- routes ---

// Return the existing schedule instead of creating a duplicate.
scheduleRouter.post("/create", async (req, res) => {
    const owner = await getScheduleOwner(req, res);

    if (!owner) {
        return;
    }

    let schedule = await Schedule.findById(owner.scheduleId);

    if (!schedule) {
        return res.status(404).json({
            msg: "Schedule not found"
        });
    }

    return res.status(200).json({
        schedule
    });
});

// A schedule belongs to its user or group.
// Delete the owner to delete its schedule.
scheduleRouter.delete("/:scheduleId/delete", async (req, res) => {
    return res.status(405).json({
        msg: "Schedules cannot be deleted independently"
    });
});

// Edit the existing schedule.
scheduleRouter.patch("/:scheduleId/edit", async (req, res) => {
    const owner = await getScheduleOwner(req, res);

    if (!owner) {
        return;
    }

    const { scheduleId } = req.params;

    if (!mongoose.isValidObjectId(scheduleId)) {
        return res.status(400).json({
            msg: "Invalid schedule id"
        });
    }

    if (owner.scheduleId.toString() !== scheduleId) {
        return res.status(404).json({
            msg: "Schedule not found"
        });
    }

    const schedule = await Schedule.findById(scheduleId);

    if (!schedule) {
        return res.status(404).json({
            msg: "Schedule not found"
        });
    }

    const { args } = req.body ?? {};

    if (!args || typeof args !== "object" || Array.isArray(args)) {
        return res.status(400).json({
            msg: "Invalid schedule arguments"
        });
    }

    // Only allow schedule fields to be edited.
    const allowedFields = ["label", "description", "color"];

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(args, field)) {
            schedule[field] = args[field];
        }
    }

    await schedule.save();

//     let userIds = new Set();
//     if (owner.collection==="User") {
//         const groups = await Group.find({ _id: { $in: owner.groups }}).select("members").lean();
//
//         for (const group in groups)
//             userIds.add(group.)
//     }

    console.log(schedule);

    return res.status(200).json({
        schedule
    });
});

// Get the owner's existing schedule and its events.
scheduleRouter.get("/all", async (req, res) => {
    const owner = await getScheduleOwner(req, res);

    if (!owner) {
        return;
    }

    const schedule = await Schedule.findById(owner.scheduleId)
        .populate("events");

    if (!schedule) {
        return res.status(404).json({
            msg: "Schedule not found"
        });
    }

    return res.status(200).json({
        schedules: [schedule]
    });
});

// --- eof ---

export default scheduleRouter;
