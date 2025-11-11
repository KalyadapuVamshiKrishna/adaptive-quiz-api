import { Schema, model, Document } from "mongoose";

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface IQuestion extends Document {
  flashcardId: Schema.Types.ObjectId;
  text: string;                        // The question text
  difficulty: Difficulty;              // "Easy" | "Medium" | "Hard"
  options: string[];                   // ["₹200", "₹250", "₹100", "₹150"]
  key: string;                         // Correct option label, e.g. "Option A"
  explanation: string;                 // Explanation of the answer
  createdAt?: Date;
}

const QuestionSchema = new Schema<IQuestion>(
  {
    flashcardId: {
      type: Schema.Types.ObjectId,
      ref: "Flashcard",
      required: true,
    },
    text: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      required: true,
    },
    options: {
      type: [String],
      required: true,
      validate: [(arr: string[]) => arr.length === 4, "Exactly 4 options required"],
    },
    key: { type: String, required: true }, // e.g. "Option A"
    explanation: { type: String, required: true },
  },
  { timestamps: true }
);

// ✅ Enforce unique difficulty per flashcard (Easy, Medium, Hard)
QuestionSchema.index({ flashcardId: 1, difficulty: 1 }, { unique: true });

export const Question = model<IQuestion>("Question", QuestionSchema);
