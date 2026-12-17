import express from "express";
import Event from "../db/models/Event.js";
import Group from "../db/models/Group.js";
import Schedule from "../db/models/Schedule.js";
import User from "../db/models/User.js";
import {requireAuth} from "./auth.js";
import { notifyUsers } from "../services/socket.js";

const eventRouter = express.Router({ mergeParams: true }); // .../schedule/:scheduleId/event
eventRouter.use(requireAuth);

// --- helpers ---

function checkDate(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    !Number.isNaN(new Date(value).getTime())
  );
}

//live updates
async function pingEvent(req, event, groupId) {
  let ids = [req.auth.userId, ...event.attendees.map(String)];
  if (groupId) {
    const group = await Group.findById(groupId).select("members").lean();
    if (group) ids = ids.concat(group.members.map(String));
  }
  notifyUsers(req.app.get("io"), ids, "event:changed", { eventId: String(event._id) });
}
// --- routes ---

eventRouter.post("/create", async (req, res) => {
  const { title, start, end, description, location, allDay, attendees } = req.body;
  const { userId, groupId, scheduleId } = req.params;

  if (!checkDate(start) || !checkDate(end))
    return res.status(400).json({ msg: "Invalid start or end time"});

  const sched = await Schedule.findById(scheduleId);
  if (!sched)
    return res.status(404).json({ msg: "Schedule not found" });

  if (userId && req.auth.userId!==sched.parent.id.toString()) // personal event owner perm
    return res.status(403).json({ msg: "Only the owner user can edit this event" });
  if (groupId) {
    const group = await Group.findById(groupId).select("members schedules").lean();
    if (!group)
      return res.status(404).json({ msg: "Group not found"});
    if (group.schedules.toString()!==scheduleId)
      return res.status(403).json({ msg: "Schedule not owned by group" });
    if (!group.members.some((memberId) => memberId.toString() === req.auth.userId)) // group members perm
      return res.status(403).json({ msg: "Only group members can edit this event" });
  }

  const event = await Event.create({
      title,
      description,
      location,
      span: {
        start: new Date(Number(start)),
        end: new Date(Number(end)),
        allDay
      },
      parent: scheduleId,
      creator: req.auth.userId
  });

  sched.events = [...sched.events, event._id];
  await sched.save();

  let att_err = [];
  if (Array.isArray(attendees))
    for (const att of attendees) {
      if (await User.exists({ _id: att })) {
        event.attendees.addToSet(att); // add att to event
        // send socket ping
      } else
        att_err.push(att);
    }
  const msg = att_err.length>0 ? `Failed to add attendees: ${att_err.join(", ")}` : "Success";

  await event.save();
  await pingEvent(req, event, groupId);
  return res.status(201).json({ event, msg });
});

// ?start=Date&end=Date   (tie-breakers)
eventRouter.get("/:eventId", async (req, res) => {
  const { userId, groupId, scheduleId, eventId } = req.params;
  const { start, end } = req.query;

  if (userId) {
    const sched = await Schedule.findById(scheduleId).select("parent").lean();
    if (!sched)
      return res.status(404).json({ msg: "Schedule not found"});
    if (req.auth.userId!==sched.parent.id.toString()) // personal event owner perm
      return res.status(403).json({ msg: "Only the owner user can view this event" });
  }
  if (groupId) {
    const group = await Group.findById(groupId).select("members schedules").lean();
    if (!group)
      return res.status(404).json({ msg: "Group not found"});
    if (group.schedules.toString()!==scheduleId)
      return res.status(403).json({ msg: "Schedule not owned by group" });
    if (!group.members.some((memberId) => memberId.toString() === req.auth.userId)) // group members perm
      return res.status(403).json({ msg: "Only group members can edit this event" });
  }

  let filter = { _id: eventId, parent: scheduleId };
  if (start) {
    if (!checkDate(Number(start)))
      return res.status(400).json({ msg: "Invalid start time"});
    filter["span.start"] = new Date(Number(start));
  }
  if (end) {
    if (!checkDate(Number(end)))
      return res.status(400).json({ msg: "Invalid end time"});
    filter["span.end"] = new Date(Number(end));
  }

  const event = await Event.findOne(filter).lean();
  if (!event)
    return res.status(404).json({ msg: "Event not found" });

  return res.status(200).json({ event });
});

// TODO: (risk) edits in personal page immediately update publicly; user actions not private
eventRouter.patch("/:eventId/edit", async (req, res) => {
  const { title, start, end, description, location, allDay, addAttendees, remAttendees } = req.body;
  const { userId, groupId, scheduleId, eventId } = req.params;

  if (start !== undefined && !checkDate(start))
    return res.status(400).json({ msg: "Invalid start time" });
  if (end !== undefined && !checkDate(end))
    return res.status(400).json({ msg: "Invalid end time" });

  const sched = await Schedule.findById(scheduleId).select("parent").lean();
  if (!sched)
    return res.status(404).json({ msg: "Schedule not found"});

  const event = await Event.findById(eventId);
  if (!event)
    return res.status(404).json({ msg: "Event not found" });
  if (event.parent.toString() !== scheduleId) {
    return res.status(404).json({ msg: "Event not in schedule" });
  }

  if (userId && req.auth.userId!==sched.parent.id.toString()) // personal event owner perm
    return res.status(403).json({ msg: "Only the owner user can edit this event" });
  if (groupId) {
    const group = await Group.findById(groupId).select("members schedules").lean();
    if (!group)
      return res.status(404).json({ msg: "Group not found"});
    if (group.schedules.toString()!==scheduleId)
      return res.status(403).json({ msg: "Schedule not owned by group" });
    if (!group.members.some((memberId) => memberId.toString() === req.auth.userId)) // group members perm
      return res.status(403).json({ msg: "Only group members can edit this event" });
  }

  if (title!==undefined) event.title = title;
  if (description!==undefined) event.description = description;
  if (location!==undefined) event.location = location;
  if (start!==undefined) event.span.start = new Date(Number(start));
  if (end!==undefined) event.span.end = new Date(Number(end));
  if (allDay!==undefined) event.span.allDay = allDay;
  if (Array.isArray(remAttendees))
    for (const att of remAttendees)
      if (event.attendees.includes(att)) event.attendees.pull(att);
  let att_err = [];
  if (Array.isArray(addAttendees))
    for (const att of addAttendees) {
      if (await User.exists({ _id: att })) {
        event.attendees.addToSet(att); // add att to event
        // send socket ping
      } else
        att_err.push(att);
    }
  const msg = att_err.length>0 ? `Failed to add attendees: ${att_err.join(", ")}` : "Success";

  await event.save();
  await pingEvent(req, event, groupId);
  return res.status(200).json({ event, msg });
});

eventRouter.delete("/:eventId/delete", async (req, res) => {
  const { userId, groupId, scheduleId, eventId } = req.params;

  const sched = await Schedule.findById(scheduleId);
  if (!sched)
    return res.status(404).json({ msg: "Schedule not found"});

  const event = await Event.findById(eventId);
  if (!event)
    return res.status(404).json({ msg: "Event not found" });
  if (event.parent.toString() !== scheduleId) {
    return res.status(404).json({ msg: "Event not in schedule" });
  }

  if (userId && req.auth.userId!==sched.parent.id.toString()) // personal event owner perm
    return res.status(403).json({ msg: "Only the owner user can delete this event" });
  if (groupId) {
    const group = await Group.findById(groupId).select("members schedules").lean();
    if (!group)
      return res.status(404).json({ msg: "Group not found"});
    if (group.schedules.toString()!==scheduleId)
      return res.status(403).json({ msg: "Schedule not owned by group" });
    if (!group.members.some((memberId) => memberId.toString() === req.auth.userId)) // group members perm
      return res.status(403).json({ msg: "Only group members can edit this event" });
  }

  sched.events.pull(event._id);
  await sched.save();
  await event.deleteOne();

  await pingEvent(req, event, groupId);
  return res.sendStatus(204);
});

// --- eof ---

export default eventRouter;
