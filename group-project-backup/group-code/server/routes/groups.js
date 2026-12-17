import express from "express";
import mongoose from "mongoose";
import Group from "../db/models/Group.js";
import User from "../db/models/User.js";
import Schedule from "../db/models/Schedule.js";
import {requireAuth} from "./auth.js";
import {notifyUsers } from "../services/socket.js";

const groupRouter = express.Router(); // /group
groupRouter.use(requireAuth);

// --- routes ---


function pingGroup(req, userIds) {
    notifyUsers(req.app.get("io"), userIds.map(String), "group:changed", {});
}

groupRouter.post("/create", async (req, res) => {
    try {
        const { name, description = "" } = req.body ?? {};

	// group name is required
	if (!name?.trim()) {
	    return res.status(400).json({
		message: "Group name is required"
	    });
	}

	// create group
	const group = await Group.create({
	    name: name.trim(),
	    description,
	    owner: req.auth.userId,

	    // creator automatically becomes first member
	    members: [req.auth.userId]
	});

	const owner = await User.findById(req.auth.userId);

	if (!owner) {
	    await group.deleteOne();

	    return res.status(404).json({
	        msg: "User not found"
	    });
	}

	owner.groups.push(group._id);
	await owner.save();

	return res.status(201).json({
	    message: "Group created successfully",
	    group
	});

    } catch (err) {
	console.error(err);

	return res.status(500).json({
	    message: "Failed to create group"
	});
    }
});

groupRouter.get("/:groupId", async (req, res) => {
    const { groupId } = req.params ?? {};

    // Validate Mongo ObjectId
    if (!mongoose.isValidObjectId(groupId)) {
	return res.status(400).json({
	  mesage: "Invalid group id"
	});
    }

    // Find the group
    const group = await Group.findById(groupId)
	.populate("owner", "username")
	.populate("members", "username");

    if (!group) {
	return res.status(404).json({
	    message: "Group no found"
	});
    }

    // Verify requesting user belongs to group
    const isMember = group.members.some(
	member => member._id.toString() === req.auth.userId
    );

    if (!isMember) {
	return res.status(403).json({
	    message: "You are not a member of this group"
	});
    }

    return res.status(200).json(group);
});

groupRouter.post("/:groupId/join", async (req, res) => {
    const { groupId } = req.params ?? {};

    if (!mongoose.isValidObjectId(groupId)) {
        return res.status(400).json({
            msg: "Invalid group id"
        });
    }

    // Find the target group.
    const group = await Group.findById(groupId);

    if (!group) {
        return res.status(404).json({
            msg: "Group not found"
        });
    }

    // Find the currently authenticated user.
    const user = await User.findById(req.auth.userId);

    if (!user) {
        return res.status(404).json({
            msg: "User not found"
        });
    }

    // Prevent duplicate joins
    if (
        group.members.some(
            member => member.toString() === req.auth.userId
        )
    ) {
        return res.status(409).json({
            msg: "Already a member"
        });
    }

    // Add the user to the group's member list.
    group.members.push(user._id);
    // Add the group to the user's group list.
    user.groups.push(group._id);

    await group.save();
    await user.save();
     pingGroup(req, group.members);
    return res.status(200).json({
        msg: "Joined group successfully"
    });
});

groupRouter.post("/:groupId/members", async (req, res) => {
    const { groupId } = req.params ?? {};
    const { userIds } = req.body ?? {};

    // Validate group ID.
    if (!mongoose.isValidObjectId(groupId)) {
        return res.status(400).json({
            msg: "Invalid group id"
        });
    }

    // Require a non-empty array of user IDs.
    if (!Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({
            msg: "At least one user ID is required"
        });
    }

    // Validate every user ID.
    if (!userIds.every(id => mongoose.isValidObjectId(id))) {
        return res.status(400).json({
            msg: "One or more user IDs are invalid"
        });
    }

    // Prevent duplicate IDs in the request.
    const uniqueUserIds = [...new Set(userIds.map(id => id.toString()))];

    if (uniqueUserIds.length !== userIds.length) {
        return res.status(400).json({
            msg: "Duplicate user IDs were provided"
        });
    }

    const group = await Group.findById(groupId);

    if (!group) {
        return res.status(404).json({
            msg: "Group not found"
        });
    }

    // Only the group owner can add other members.
    if (group.owner.toString() !== req.auth.userId) {
        return res.status(403).json({
            msg: "Only the group owner can add members"
        });
    }

    // Find all requested users.
    const users = await User.find({
        _id: { $in: uniqueUserIds }
    });

    if (users.length !== uniqueUserIds.length) {
        return res.status(404).json({
            msg: "One or more users were not found"
        });
    }

    // Prevent adding users who are already members.
    const alreadyMembers = users.some(user =>
        group.members.some(
            member => member.toString() === user._id.toString()
        )
    );

    if (alreadyMembers) {
        return res.status(409).json({
            msg: "One or more users are already group members"
        });
    }

    // Check the group's maximum membership.
    const groupMax = Number(process.env.GROUP_MEMBER_MAX);

    if (group.members.length + users.length > groupMax) {
        return res.status(400).json({
            msg: "Adding these users would exceed the group member limit"
        });
    }

    // Check each user's maximum group memberships.
    const userGroupMax = Number(process.env.USER_GROUP_MAX);

    if (users.some(user => user.groups.length >= userGroupMax)) {
        return res.status(400).json({
            msg: "One or more users have reached their group membership limit"
        });
    }

    // Update both sides of the membership relationship.
    for (const user of users) {
        group.members.push(user._id);
        user.groups.push(group._id);
        await user.save();
    }

    await group.save();
    pingGroup(req, group.members); 
    await group.populate("members", "username");

    return res.status(200).json({
        msg: "Members added successfully",
        group
    });
});

groupRouter.post("/:groupId/leave", async (req, res) => {
    const { groupId } = req.params ?? {};

    if (!mongoose.isValidObjectId(groupId)) {
    	return res.status(400).json({
            msg: "Invalid group id"
    	});
    }

    const group = await Group.findById(groupId);

    if (!group) {
    	return res.status(404).json({
      	    msg: "Group not found"
    	});
    }

    const user = await User.findById(req.auth.userId);

    if (!user) {
    	return res.status(404).json({
       	    msg: "User not found"
    	});
    }

    // Verify the user is actually a member.
    const isMember = group.members.some(
    	member => member.toString() === req.auth.userId
    );

    if (!isMember) {
    	return res.status(409).json({
       	  msg: "User is not a member"
    	});
    }

    // Prevent owner from leaving their own group
    if (group.owner.toString() === req.auth.userId) {
    	return res.status(409).json({
       	    msg: "Group owner cannot leave group"
    	});
    }

    // Remove the user from the group's member list.
    group.members.pull(user._id);

    // Remove the group from the user's group membership list.
    user.groups.pull(group._id);

    await group.save();
    await user.save();
    pingGroup(req, [...group.members, user._id]);
    return res.status(200).json({
    	msg: "Left group successfully"
    });
});

groupRouter.patch("/:groupId/edit", async (req, res) => {
    const { groupId } = req.params ?? {};
const { name, description } = req.body ?? {};

    if (!mongoose.isValidObjectId(groupId)) {
	return res.status(400).json({
	    msg: "Invalid group id"
	});
    }

    // Ensures at least one field is being edited.
    if (name === undefined && description === undefined) {
	return res.status(400).json({
	    msg: "Missing edit fields"
	});
    }

    const group = await Group.findById(groupId).populate("schedules");

    if (!group) {
	return res.status(404).json({
	    msg: "Group not found"
	});
    }

    // Only group owner can edit group.
    if (group.owner.toString() !== req.auth.userId) {
	return res.status(403).json({
	    msg: "Only the group owner can edit this group"
	});
    }

    // Update fields only if supplied.
    if (name !== undefined)
	group.name = name;

    if (description !== undefined)
	group.description = description;

    await group.save();
    pingGroup(req, group.members);
    return res.status(200).json({
	msg: "Group updated successfully",
	group
    });
});

groupRouter.delete("/:groupId/delete", async (req, res) => {
    const { groupId } = req.params ?? {};

    if (!mongoose.isValidObjectId(groupId)) {
	return res.status(400).json({
	    msg: "Invalid group id"
	});
    }

    const group = await Group.findById(groupId);

    if (!group) {
	return res.status(404).json({
	    msg: "Group not found"
	});
    }

    // Only owner can delete
    if (group.owner.toString() !== req.auth.userId) {
	return res.status(403).json({
	    msg: "Only the group owner can delete this group"
	});
    }

    // remove the group from every member's User.groups array.
    await User.updateMany(
	{ groups: group._id },
	{ $pull: { groups: group._id } }
    );

    // Delete the group's schedule.
    if (group.schedules) {
	await Schedule.findByIdAndDelete(group.schedules);
    }

    // Delete the group itself.
    const formerMembers = [...group.members];
    await group.deleteOne();
    pingGroup(req, formerMembers);
    
    return res.status(200).json({
	msg: "Group deleted successfully"
    });
});

// --- eof ---

export default groupRouter;
