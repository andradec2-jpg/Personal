import mongoose from "mongoose";
import "dotenv/config";

const LABEL_MAX = process.env.LABEL_MAX;
const DESC_MAX = process.env.DESCRIPTION_MAX;
const EVENT_MAX = process.env.SCHEDULE_EVENT_MAX;

const HEX_REGEX = /^#[0-9a-zA-Z]{6}$/; // #RRGGBBTT (contains transparency)
const OWNER_OPTS = ['Group', 'User']; // potential schedule owners
const _id = mongoose.Schema.Types.ObjectId;

const scheduleSchema = new mongoose.Schema(
    {
        label: {
            type: String,
            trim: true,
            required: true,
            validate: {
                validator: label => label!=null && label.length <= LABEL_MAX,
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
        color: {
            type: String,
            required: true,
            match: HEX_REGEX,
            default: "#5C8763" // olive green
        },
        parent: {
            id: {
                type: _id,
                required: true,
                refPath: "refModels"
            },
            collection: {
                type: String,
                trim: true,
                required: true,
                validate: {
                    validator: ref => ref!==null && OWNER_OPTS.includes(ref.trim()),
                    message: `Schedule parent must be ${OWNER_OPTS.join(" or ")}`
                }
            }
        },
        refModels: {
            type: String,
            select: false,
            enum: OWNER_OPTS
        },
        events: {
            type: [{
                type: _id,
                ref: "Event",
            }],
            default: [],
            set: (arr) => [...new Set(arr)],
            validate: {
                validator: events => events!==null && events.length <= EVENT_MAX,
                message: `Attendees cannot exceed ${EVENT_MAX}`
            },
        },
    },
    // { timestamps: true }
);

export default mongoose.model("Schedule", scheduleSchema);
