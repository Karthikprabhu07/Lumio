import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },
    message: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    type: {
      type: String,
      enum: ["direct_message", "group_message", "group_invite", "admin_promoted", "mention"],
      required: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [120, "Notification title cannot exceed 120 characters"],
      required: true,
    },
    body: {
      type: String,
      trim: true,
      maxlength: [300, "Notification body cannot exceed 300 characters"],
      default: "",
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ conversation: 1, recipient: 1 });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
