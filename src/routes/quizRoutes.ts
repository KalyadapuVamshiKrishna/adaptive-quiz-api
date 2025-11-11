import { Router } from "express";
import {
  getAllTopics,
  startQuiz,
  getAwarenessCard,
  getQuestionByRating,
  submitAnswer,
  getFlashcard, // optional, still useful for debugging or review
} from "../controllers/quizController";

const router = Router();

/* ============================================================
   🔹 Topics
   ------------------------------------------------------------
   /api/quizzes/topics                → Get all topics
   /api/quizzes/start                 → Start a new quiz session
============================================================ */
router.get("/topics", getAllTopics);
router.post("/start", startQuiz);

/* ============================================================
   🔹 Awareness (Flashcard) Flow
   ------------------------------------------------------------
   /api/quizzes/awareness/next        → Get the next awareness card
============================================================ */
router.post("/awareness/next", getAwarenessCard);

/* ============================================================
   🔹 Question Flow
   ------------------------------------------------------------
   /api/quizzes/flashcards/:flashcardId/questions/by-rating
       → Get one question based on awareness rating

   /api/quizzes/questions/submit
       → Submit an answer and get feedback + next step
============================================================ */
router.post("/flashcards/:flashcardId/questions/by-rating", getQuestionByRating);
router.post("/questions/submit", submitAnswer);

/* ============================================================
   🔹 Utility (Optional)
   ------------------------------------------------------------
   /api/quizzes/flashcards/:flashcardId
       → Get a single flashcard (useful for debug or review)
============================================================ */
router.get("/flashcards/:flashcardId", getFlashcard);

export default router;
