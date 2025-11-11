import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { Topic } from "../models/Topic";
import { Subtopic } from "../models/Subtopic";
import { Flashcard } from "../models/Flashcard";
import { Question } from "../models/Question";

dotenv.config();

const filePath = path.join(__dirname, "../../data/questions.json");

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log("✅ Connected to MongoDB");

    const rawData = fs.readFileSync(filePath, "utf-8");
    const topics = JSON.parse(rawData);

    // Clean old data
    await Promise.all([
      Topic.deleteMany({}),
      Subtopic.deleteMany({}),
      Flashcard.deleteMany({}),
      Question.deleteMany({}),
    ]);

    for (const topicData of topics) {
      const topic = await Topic.create({ name: topicData.topic });

      for (const sub of topicData.subtopics) {
        const subtopic = await Subtopic.create({
          topicId: topic._id,
          name: sub.name,
        });

        for (const fc of sub.flashcards) {
          const flashcard = await Flashcard.create({
            topicId: topic._id,
            subtopicId: subtopic._id,
            topic: topic.name,
            subTopic: subtopic.name,
            question: fc.question,
            answer: fc.answer,
          });

          for (const q of fc.questions) {
            await Question.create({
              flashcardId: flashcard._id,
              text: q.text,
              difficulty: q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1).toLowerCase(),
              options: q.options,
              key: q.key,
              explanation: q.explanation,
            });
          }
        }
      }
    }

    console.log("🌱 Database seeding completed successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error seeding database:", err);
    process.exit(1);
  }
}

seedDatabase();
