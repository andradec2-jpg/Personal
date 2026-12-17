import mongoose from "mongoose";
import "dotenv/config";

const ATT_MAX = process.env.EVENT_ATTENDEE_MAX;
const LABEL_MAX = process.env.LABEL_MAX;
const DESC_MAX = process.env.DESCRIPTION_MAX;
const LOC_MAX = process.env.LOCATION_MAX;

const _id = mongoose.Schema.Types.ObjectId;

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      required: true,
      validate: {
        validator: label => label!==null && label.length <= LABEL_MAX,
        message: `Label char-length cannot exceed ${LABEL_MAX}`
      }
    },
    description: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: desc => desc!==null && desc.length <= DESC_MAX,
        message: `Description char-length cannot exceed ${DESC_MAX}`
      }
    },
    location: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: loc => loc!==null && loc.length <= LOC_MAX,
        message: `Location char-length cannot exceed ${LOC_MAX}`
      }
    },
    span: {
      start: {
        type: Date,
        required: true
      },
      end:  {
        type: Date,
        required: true
      },
      allDay: {
        type: Boolean,
        default: false
      }
    },
    parent: {
      type: _id,
      ref: "Schedule",
      immutable: true,
      required: true
    },
    creator: {
      type: _id,
      ref: "User",
      immutable: true,
      required: true
    },
    attendees: {
      type: [{
        type: _id,
        ref: "User",
      }],
      required: true,
      default: [],
      set: (arr) => [...new Set(arr)],
      validate: {
        validator: attendees => attendees!==null && attendees.length <= ATT_MAX,
        message: `Attendees cannot exceed ${ATT_MAX}`
      },
    },
  },
  { timestamps: true }
);

eventSchema.pre("validate", function () {
  if (this.start && this.end && this.end <= this.start) {
    this.invalidate("end", "End time must be after start time");
  }
});

// Speeds up "what events does this user have between X and Y" queries
eventSchema.index({ owner: 1, start: 1 });
eventSchema.index({ attendees: 1, start: 1 });

export default mongoose.model("Event", eventSchema);
// renamed from Event to EventSpan to prevent conflict with JS events
