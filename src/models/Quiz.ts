// src/models/Quiz.ts
import { Schema, model, Document } from "mongoose";

const QuestionEntrySchema = new Schema({
  questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
  order: Number,
  dueAt: Date,
  answeredAt: Date,
  submittedOption: String,
  correct: Boolean,
  timedOut: Boolean,
});

export interface IQuiz extends Document {
  conceptId: Schema.Types.ObjectId;
  rating: number;
  questions: typeof QuestionEntrySchema[];
  score: number;
  status: "ongoing" | "completed";
  createdAt: Date;
}

const QuizSchema = new Schema<IQuiz>({
  conceptId: { type: Schema.Types.ObjectId, ref: "Concept", required: true },
  rating: { type: Number, required: true },
  questions: [QuestionEntrySchema],
  score: { type: Number, default: 0 },
  status: { type: String, enum: ["ongoing", "completed"], default: "ongoing" },
  createdAt: { type: Date, default: Date.now },
});

export const Quiz = model<IQuiz>("Quiz", QuizSchema);
