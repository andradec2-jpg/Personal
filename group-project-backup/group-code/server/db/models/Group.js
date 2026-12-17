import mongoose from "mongoose";
import Schedule from "./Schedule.js";
import "dotenv/config";

//Maximum number of users that may belong to a group at one time.
const MEMBER_MAX = Number(process.env.GROUP_MEMBER_MAX);

// Convenience alias so ObjectedId declarations are shorter throughout the schema.
const _id = mongoose.Schema.Types.ObjectId;

// Group Schema represents a project team/group in CanvasGroups.
// A group contains: an owner/admin, members, a shared schedule, 
// optional role/permission assignments
const groupSchema = new mongoose.Schema(
    {
        // Name displayed to users
        name: {
          type: String,
          required: true,
          trim: true
        },

        // Optional description of the group.

        description: {
          type: String,
          required: false,
          default: "",
          trim: true
        },

        // User who created the group.
        // Has permissions to edit, delete, and manage memberships
        owner: {
          type: _id,
          ref: "User",
          required: true
        },

        // List of members belonging to the group.
        // Each entry references a User document.
        members: {
          type: [{
            type: _id,
            ref: "User"
          }],
          required: true,

          default: [],

          // Prevent group from growing beyond the configured maximum size.
          validate: {
            validator: memberList => memberList.length <= MEMBER_MAX,
            message: `Memberships cannot exceed ${MEMBER_MAX}`
          }
        },

        // Shared group schedule/calendar.
        // Every group receives a schedule when it is first created.
        schedules: {
	  type: _id,
	  ref: "Schedule",
	  required: true
        },

	// TO DO:
	// Future support for permissions.
	permissions: {
	  type: Map,
	  of: String,
	  default: {}
	}
    },

    // timestamps: true
    { timestamps: true }
);

groupSchema.pre("validate", async function () {
  if (this.isNew && !this.schedules) {
    const schedule = await Schedule.create({
      parent: { collection: "Group", id: this._id },
      label: this.name,
    });
    this.schedules = schedule._id;
  }
});


/* Export the model so it can be used by: 
* - groups.js routes
* - availability calculations
* - scheduling features
* - socket updates
*/
export default mongoose.model("Group", groupSchema);
