import { Schema, model, Document } from "mongoose";

export interface ISubtopic extends Document {
  topicId: Schema.Types.ObjectId;
  name: string;
  createdAt?: Date;
}

const SubtopicSchema = new Schema<ISubtopic>(
  {
    topicId: {
      type: Schema.Types.ObjectId,
      ref: "Topic",
      required: true,
    },
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

SubtopicSchema.index({ topicId: 1, name: 1 }, { unique: true });

export const Subtopic = model<ISubtopic>("Subtopic", SubtopicSchema);
