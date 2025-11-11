// src/models/Concept.ts
import { Schema, model, Document, Model } from "mongoose";

/**
 * ===============================
 * 🔹 Concept Interface
 * ===============================
 */
export interface IConcept extends Document {
  topic: string;
  subTopic: string;
  flashcard: string;
  formula: string;
  hint?: string;
  createdAt: Date;
  updatedAt: Date;

  // Virtuals
  displayName: string;
}

/**
 * ===============================
 * 🔹 Static Model Methods
 * ===============================
 */
export interface ConceptModel extends Model<IConcept> {
  findByTopic(topic: string): Promise<IConcept[]>;
  findAllTopics(): Promise<string[]>;
}

/**
 * ===============================
 * 🔹 Schema Definition
 * ===============================
 */
const ConceptSchema = new Schema<IConcept>(
  {
    topic: {
      type: String,
      required: [true, "Topic name is required"],
      trim: true,
      minlength: [2, "Topic name must be at least 2 characters long"],
      maxlength: [100, "Topic name cannot exceed 100 characters"],
    },
    subTopic: {
      type: String,
      required: [true, "Subtopic name is required"],
      trim: true,
      minlength: [2, "Subtopic name must be at least 2 characters long"],
      maxlength: [100, "Subtopic name cannot exceed 100 characters"],
    },
    flashcard: {
      type: String,
      required: [true, "Flashcard text is required"],
      trim: true,
      minlength: [5, "Flashcard must have at least 5 characters"],
      maxlength: [500, "Flashcard cannot exceed 500 characters"],
    },
    formula: {
      type: String,
      required: [true, "Formula is required"],
      trim: true,
      minlength: [1, "Formula cannot be empty"],
    },
    hint: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true, // auto adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/**
 * ===============================
 * 🔹 Indexing
 * ===============================
 */
ConceptSchema.index({ topic: 1, subTopic: 1 }, { unique: true }); // Prevent duplicates
ConceptSchema.index({ topic: "text", subTopic: "text" }); // For search & filtering

/**
 * ===============================
 * 🔹 Virtuals
 * ===============================
 */
ConceptSchema.virtual("displayName").get(function (this: IConcept) {
  const topic = this.topic || "";
  const sub = this.subTopic || "";
  return sub ? `${topic} — ${sub}` : topic;
});

/**
 * ===============================
 * 🔹 Middleware
 * ===============================
 */
ConceptSchema.pre<IConcept>("save", function (next) {
  this.topic = this.topic.trim();
  this.subTopic = this.subTopic.trim();
  this.flashcard = this.flashcard.trim();
  this.formula = this.formula.trim();
  if (this.hint) this.hint = this.hint.trim();
  next();
});

/**
 * ===============================
 * 🔹 Static Helper Methods
 * ===============================
 */
ConceptSchema.statics.findByTopic = async function (topic: string) {
  return this.find({ topic }).sort({ subTopic: 1 }).lean();
};

ConceptSchema.statics.findAllTopics = async function () {
  const results = await this.aggregate([{ $group: { _id: "$topic" } }]);
  return results.map((r) => r._id);
};

/**
 * ===============================
 * 🔹 Export Model
 * ===============================
 */
export const Concept = model<IConcept, ConceptModel>("Concept", ConceptSchema);
