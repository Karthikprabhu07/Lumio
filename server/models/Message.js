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
      maxlength: [8000, "Message payload cannot exceed 8000 characters"],
      default: "",
    },
    isEncrypted: {
      type: Boolean,
      default: false,
    },
    iv: {
      type: String,
      default: null,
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
  const rawContent = typeof this.content === "string" ? this.content : "";
  const hasContent = this.isEncrypted ? rawContent.length > 0 : rawContent.trim().length > 0;
  const hasAttachment = Boolean(this.attachment && (this.attachment.url || this.attachment.name));
  if (!this.deleted && !hasContent && !hasAttachment) {
    this.invalidate("content", "Message must contain text or an attachment");
  }
  if (!this.deleted && this.isEncrypted && (!this.iv || typeof this.iv !== "string")) {
    this.invalidate("iv", "Encrypted messages require an initialization vector");
  }
});

messageSchema.index({ conversation: 1, deleted: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ conversation: 1, readBy: 1 });
messageSchema.index({ content: "text" });

const Message = mongoose.model("Message", messageSchema);

export default Message;
