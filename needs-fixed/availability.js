import express from "express";
import mongoose from "mongoose";
import Event from "../db/models/Event.js";
import User from "../db/models/User.js";
import Schedule from "../db/models/Schedule.js";
import Group from "../db/models/Group.js";
import { requireAuth } from "./auth.js";

const availabilityRouter = express.Router({ mergeParams: true }); // /group/:groupId/availability/
availabilityRouter.use(requireAuth);

// --- helpers ---

// Merge overlapping/touching [start, end] intervals into one sorted list
function mergeIntervals(intervals) {
  const sorted = [...intervals].sort(
    (a, b) => a.start - b.start
  );

  const merged = [];

  for (const cur of sorted) {
    const last = merged[merged.length - 1];

    if (last && cur.start <= last.end) {
      if (cur.end > last.end) {
        last.end = new Date(cur.end);
      }
    } else {
      merged.push({
        start: new Date(cur.start),
        end: new Date(cur.end)
      });
    }
  }

  return merged;
}

// Clip busy intervals to the requested analysis range.
function clipIntervals(intervals, rangeStart, rangeEnd) {
  return intervals
    .filter(
      interval =>
        interval.start < rangeEnd &&
        interval.end > rangeStart
    )
    .map(interval => ({
      start: new Date(
        Math.max(interval.start.getTime(), rangeStart.getTime())
      ),
      end: new Date(
        Math.min(interval.end.getTime(), rangeEnd.getTime())
      )
    }));
}

// Calculate timespans where the number of unavailable
// members does not exceed the specified tolerance.
function analyzeAvailability(
  busyByUser,
  members,
  rangeStart,
  rangeEnd,
  tolerance
) {
  const boundaries = new Set([
    rangeStart.getTime(),
    rangeEnd.getTime()
  ]);

  // Every busy interval creates two boundaries.
  for (const intervals of busyByUser.values()) {
    for (const interval of intervals) {
      boundaries.add(interval.start.getTime());
      boundaries.add(interval.end.getTime());
    }
  }

  const sorted = [...boundaries].sort((a, b) => a - b);

  const slots = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];

    if (start >= end) continue;

    // Determine which members are busy during this segment.
    const unavailable = [];

    for (const member of members) {
      const intervals = busyByUser.get(member._id.toString()) || [];

      const isBusy = intervals.some(
        interval =>
          interval.start.getTime() < end &&
          interval.end.getTime() > start
      );

      if (isBusy) {
        unavailable.push(member._id.toString());
      }
    }

    // Skip segments exceeding the tolerance.
    if (unavailable.length > tolerance) continue;

    const previous = slots[slots.length - 1];

    // Merge adjacent segments with identical unavailable members.
    if (
      previous &&
      previous.end.getTime() === start &&
      JSON.stringify(previous.unavailableMembers) ===
        JSON.stringify(unavailable)
    ) {
      previous.end = new Date(end);
    } else {
      slots.push({
        start: new Date(start),
        end: new Date(end),
        unavailableMembers: unavailable
      });
    }
  }

  // Add available-member information to every result.
  return slots.map(slot => {
    const availableMembers = members
      .filter(
        member =>
          !slot.unavailableMembers.includes(member._id.toString())
      )
      .map(member => member._id.toString());

    return {
      ...slot,
      availableMembers,
      availableCount: availableMembers.length
    };
  });
}

// --- routes ---

// Returns each  user's busy times plus the slots when EVERYONE  is free.
// The logged-in user is always included.
availabilityRouter.get("", async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { start, end } = req.query;

    // Validate group ID.
    if (!mongoose.isValidObjectId(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    // Validate date range.
    if (!start || !end) {
      return res.status(400).json({
        message: "start and end are required"
      });
    }

    const rangeStart = new Date(start);
    const rangeEnd = new Date(end);

    if (
      isNaN(rangeStart.getTime()) ||
      isNaN(rangeEnd.getTime()) ||
      rangeEnd <= rangeStart
    ) {
      return res.status(400).json({
        message: "Invalid start/end range"
      });
    }

    // Validate tolerance.
    const tolerance = Number(req.query.tolerance ?? 0);

    if (
      !Number.isInteger(tolerance) ||
      tolerance < 0
    ) {
      return res.status(400).json({
        message: "Tolerance must be a non-negative integer"
      });
    }

    // Retrieve the group.
    const group = await Group.findById(groupId)
      .select("members schedules")
      .lean();

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    // Verify the requesting user belongs to the group.
    const requesterIsMember = group.members.some(
      member => member.toString() === req.auth.userId
    );

    if (!requesterIsMember) {
      return res.status(403).json({
        message: "You are not a member of this group"
      });
    }

    // --- excluded members ---

    const excludeParam = req.query.exclude || "";

    const excludedIds = String(excludeParam)
      .split(",")
      .map(id => id.trim())
      .filter(Boolean);

    if (excludedIds.some(id => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        message: "Invalid excluded member ID"
      });
    }

    const uniqueExcluded = [...new Set(excludedIds)];

    // Exclusions must belong to the requested group.
    const groupMemberIds = group.members.map(
      member => member.toString()
    );

    if (
      uniqueExcluded.some(id => !groupMemberIds.includes(id))
    ) {
      return res.status(400).json({
        message: "Excluded users must belong to the group"
      });
    }

    // Remove excluded members from the analysis.
    const includedIds = groupMemberIds.filter(
      id => !uniqueExcluded.includes(id)
    );

    if (includedIds.length === 0) {
      return res.status(400).json({
        message: "At least one group member must be included"
      });
    }

    if (tolerance > includedIds.length) {
      return res.status(400).json({
        message: "Tolerance cannot exceed the number of included members"
      });
    }

    // --- retrieve members and personal schedules ---

    const members = await User.find({
      _id: { $in: includedIds }
    })
      .select("username schedules")
      .lean();

    if (members.length === 0) {
      return res.status(404).json({
        message: "No group members found"
      });
    }

    // Map each personal schedule to its owner.
    const scheduleOwners = new Map();

    const personalScheduleIds = members
      .filter(member => member.schedules)
      .map(member => {
        const scheduleId = member.schedules.toString();

        scheduleOwners.set(
          scheduleId,
          member._id.toString()
        );

        return member.schedules;
      });

    const busyByUser = new Map(
      members.map(member => [
        member._id.toString(),
        []
      ])
    );

    // --- personal events ---

    // Personal events block their schedule owners.
    if (personalScheduleIds.length > 0) {
      const personalEvents = await Event.find({
        parent: { $in: personalScheduleIds },
        "span.start": { $lt: rangeEnd },
        "span.end": { $gt: rangeStart }
      })
        .select("parent span")
        .lean();

      for (const event of personalEvents) {
        const ownerId = scheduleOwners.get(
          event.parent.toString()
        );

        if (!ownerId) continue;

        busyByUser.get(ownerId).push({
          start: event.span.start,
          end: event.span.end
        });
      }
    }

    // --- group events  ---

    // Group events only block their listed attendees.
    // Events without attendees do not block availability.
    if (group.schedules) {
      const groupEvents = await Event.find({
        parent: group.schedules,
        attendees: { $in: includedIds },
        "span.start": { $lt: rangeEnd },
        "span.end": { $gt: rangeStart }
      })
        .select("attendees span")
        .lean();

      for (const event of groupEvents) {
        for (const attendee of event.attendees) {
          const attendeeId = attendee.toString();

          if (!busyByUser.has(attendeeId)) continue;

          busyByUser.get(attendeeId).push({
            start: event.span.start,
            end: event.span.end
          });
        }
      }
    }

    // --- normalize busy intervals ---

    for (const [userId, intervals] of busyByUser) {
      busyByUser.set(
        userId,
        mergeIntervals(
          clipIntervals(intervals, rangeStart, rangeEnd)
        )
      );
    }

    // --- analyze availability ---

    const slots = analyzeAvailability(
      busyByUser,
      members,
      rangeStart,
      rangeEnd,
      tolerance
    );

    // Fully available timespans (tolerance = 0).
    const commonFree = slots.filter(
      slot => slot.unavailableMembers.length === 0
    );

    // --- response ---

    return res.status(200).json({
      range: {
        start: rangeStart,
        end: rangeEnd
      },

      tolerance,

      excluded: uniqueExcluded,

      members: members.map(member => ({
        id: member._id,
        username: member.username
      })),

      // Timespans meeting the requested tolerance.
      slots,

      // Timespans when every included member is free.
      commonFree,

      // Busy times only; no private event details.
      users: members.map(member => ({
        user: {
          id: member._id,
          username: member.username
        },
        busy: busyByUser.get(member._id.toString())
      }))
    });

  } catch (error) {
    next(error);
  }
});

export default availabilityRouter;
