import { Schema, model, Document } from "mongoose";

export interface IFlashcard extends Document {
  topicId: Schema.Types.ObjectId;        // Reference to Topic
  subtopicId: Schema.Types.ObjectId;     // Reference to Subtopic
  topic: string;                         // "SI and CI"
  subTopic: string;                      // "Simple Interest"
  question: string;                      // Concept prompt — "Do you remember the formula for SI?"
  answer: string;                        // "$SI=\\dfrac{PTR}{100}$"
  explanation?: string;                  // Optional conceptual note
  formulaLatex?: string;                 // For mathematical LaTeX rendering (optional)
  hint?: string;                         // Optional hint or additional info
  createdAt?: Date;
}

const FlashcardSchema = new Schema<IFlashcard>(
  {
    topicId: { type: Schema.Types.ObjectId, ref: "Topic", required: true },
    subtopicId: { type: Schema.Types.ObjectId, ref: "Subtopic", required: true },
    topic: { type: String, required: true, trim: true },
    subTopic: { type: String, required: true, trim: true },
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true },
    explanation: { type: String },
    formulaLatex: { type: String },
    hint: { type: String },
  },
  { timestamps: true }
);

// ✅ Ensure no duplicate flashcards for the same subtopic with same question
FlashcardSchema.index({ subtopicId: 1, question: 1 }, { unique: true });

export const Flashcard = model<IFlashcard>("Flashcard", FlashcardSchema);
