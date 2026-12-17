import mongoose from "mongoose";
import Schedule from "./Schedule.js";
import "dotenv/config";

const NAME_MIN = Number(process.env.USERNAME_MIN);
const NAME_MAX = Number(process.env.USERNAME_MAX);
const PRONOUN_MAX = Number(process.env.PRONOUNS_MAX);
const GROUP_MAX = Number(process.env.USER_GROUP_MAX);
const NAME_REGEX = RegExp(process.env.USERNAME_REGEX);
// const SCHEDULE_MAX = Number(process.env.USER_PERSONAL_SCHEDULE_MAX);

const _id = mongoose.Schema.Types.ObjectId;

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minLength: NAME_MIN,
      maxLength: NAME_MAX,
      match: NAME_REGEX
    },
    pronouns: {
      type: String,
      required: false,
      trim: true,
      maxLength: PRONOUN_MAX
    },
    groups: {
      type: [{
        type: _id,
        ref: "Group"
      }],
      set: (arr) => [...new Set(arr)],
      required: true,
      default: [],
      validate: {
        validator: groupList => groupList.length <= GROUP_MAX,
        message: `Memberships cannot exceed ${GROUP_MAX}`
      },
    },
    schedules: {
      type: _id, 
      ref: "Schedule"
    },
    credentials: {
      password: { // bcrypt
        type: String,
        required: true,
        select: false
      },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
      }
      // token: { // for refresh persistence
      //   type: String,
      //   required: true,
      //   select: false
      // }
    }
  },
  // { timestamps: true }
);

userSchema.pre("validate", async function () {
  if (this.isNew && !this.schedules) {
    const schedule = await Schedule.create({
      parent: { collection: "User", id: this._id },
      label: "Personal",
    });
    this.schedules = schedule._id;
  }
});

export default mongoose.model("User", userSchema);
