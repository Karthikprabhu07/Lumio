import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["image", "file", ""],
      default: "",
    },
    url: { type: String, default: "" },
    publicId: { type: String, default: "" },
    name: { type: String, default: "" },
    size: { type: String, default: "" },
    mimeType: { type: String, default: "" },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      trim: true,
      maxlength: [4000, "Message cannot exceed 4000 characters"],
      default: "",
    },
    type: {
      type: String,
      enum: ["text", "image", "file", "system"],
      default: "text",
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    attachment: {
      type: attachmentSchema,
      default: undefined,
    },
    deliveredTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    edited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
      default: null,
    },
    deleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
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

messageSchema.pre("validate", function validateContentOrAttachment() {
  const hasContent = typeof this.content === "string" && this.content.trim().length > 0;
  const hasAttachment = Boolean(this.attachment && (this.attachment.url || this.attachment.name));
  if (!this.deleted && !hasContent && !hasAttachment) {
    this.invalidate("content", "Message must contain text or an attachment");
  }
});

messageSchema.index({ conversation: 1, deleted: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ conversation: 1, readBy: 1 });
messageSchema.index({ content: "text" });

const Message = mongoose.model("Message", messageSchema);

export default Message;
