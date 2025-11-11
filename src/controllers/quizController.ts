import { Request, Response } from "express";
import mongoose from "mongoose";
import { Topic } from "../models/Topic";
import { Subtopic } from "../models/Subtopic";
import { Flashcard } from "../models/Flashcard";
import { Question } from "../models/Question";

// --- TYPE DEFINITIONS FOR SESSION STATE (Client-Side Managed) ---
interface QuizSessionState {
  topicId: string;
  subtopicIds: string[];
  currentSubtopicIndex: number;
  completedFlashcardIds: string[];
}

// ============================================================
// 🔹 GET /api/quizzes/topics
// → Returns all topics (No change needed)
// ============================================================
export async function getAllTopics(req: Request, res: Response) {
  try {
    const topics = await Topic.find({}, "_id name").sort({ name: 1 }).lean();

    if (!topics.length)
      return res.status(404).json({ error: "No topics found" });

    res.status(200).json(
      topics.map((t) => ({
        id: t._id,
        name: t.name,
      }))
    );
  } catch (err) {
    console.error("Error fetching topics:", err);
    res.status(500).json({ error: "Failed to fetch topics" });
  }
}


// ============================================================
// 🔹 POST /api/quizzes/start
// → Initializes a new quiz session for a topic.
// → Returns the initial state and the first Awareness Card.
// ============================================================
export async function startQuiz(req: Request, res: Response) {
  try {
    const { topicId } = req.body;

    if (!mongoose.isValidObjectId(topicId))
      return res.status(400).json({ error: "Invalid topicId" });

    // 1. Get all Subtopics for the selected Topic
    const subtopics = await Subtopic.find(
      { topicId },
      "_id name"
    ).sort({ _id: 1 }).lean(); // Sort by ID to ensure consistent order

    if (!subtopics.length)
      return res.status(404).json({ error: "No subtopics found for this topic" });
    
    const firstSubtopicId = subtopics[0]._id;

    // 2. Get the first Flashcard for the first Subtopic
    const firstFlashcard = await Flashcard.findOne(
      { subtopicId: firstSubtopicId },
      "_id question answer"
    ).sort({ _id: 1 }).lean();

    if (!firstFlashcard) {
      return res.status(404).json({ error: `Subtopic "${subtopics[0].name}" has no flashcards.` });
    }

    // 3. Initialize the session state
    const sessionState: QuizSessionState = {
      topicId: topicId,
      subtopicIds: subtopics.map(s => s._id.toString()),
      currentSubtopicIndex: 0,
      completedFlashcardIds: [],
    };
    
    // 4. Return initial state and the first awareness card
    res.status(200).json({
      sessionState,
      status: "AWARENESS_CARD",
      subtopicName: subtopics[0].name,
      flashcard: {
        id: firstFlashcard._id.toString(),
        question: firstFlashcard.question,
        answer: firstFlashcard.answer,
      },
    });
  } catch (err) {
    console.error("Error starting quiz:", err);
    res.status(500).json({ error: "Failed to start quiz" });
  }
}


// ============================================================
// 🔹 POST /api/quizzes/awareness/next
// → Returns the next Awareness Card based on session state.
// ============================================================
export async function getAwarenessCard(req: Request, res: Response) {
  try {
    const { sessionState }: { sessionState: QuizSessionState } = req.body; 
    let { subtopicIds, currentSubtopicIndex, completedFlashcardIds } = sessionState;

    if (!subtopicIds || typeof currentSubtopicIndex !== 'number') {
      return res.status(400).json({ error: "Invalid session state provided." });
    }

    let flashcard = null;
    let subtopicName = "";
    let currentSubtopicId = subtopicIds[currentSubtopicIndex];

    // Loop through subtopics to find next uncompleted flashcard
    while (currentSubtopicIndex < subtopicIds.length) {
      currentSubtopicId = subtopicIds[currentSubtopicIndex];

      // 🔍 Find an uncompleted flashcard in the current subtopic
      const uncompletedFlashcards = await Flashcard.find({
        subtopicId: new mongoose.Types.ObjectId(currentSubtopicId),
        _id: { $nin: completedFlashcardIds.map(id => new mongoose.Types.ObjectId(id)) }
      }).sort({ _id: 1 }).lean();

      if (uncompletedFlashcards.length > 0) {
        flashcard = uncompletedFlashcards[0];
        const subtopic = await Subtopic.findById(currentSubtopicId, "name").lean();
        subtopicName = subtopic ? subtopic.name : "Concept";

        // ✅ Keep same subtopic index (don’t move yet)
        sessionState.currentSubtopicIndex = currentSubtopicIndex;
        break;
      }

      // Move to next subtopic if no uncompleted flashcards left
      currentSubtopicIndex++;
      sessionState.currentSubtopicIndex = currentSubtopicIndex;
    }

    // ✅ Check if all subtopics and flashcards are done
    if (!flashcard) {
      return res.status(200).json({
        status: "QUIZ_END",
        message: "All flashcards completed!",
        sessionState,
      });
    }

    // ✅ Return next awareness card normally
    res.status(200).json({
      status: "AWARENESS_CARD",
      sessionState,
      subtopicName,
      flashcard: {
        id: flashcard._id.toString(),
        question: flashcard.question,
        answer: flashcard.answer,
      },
    });
  } catch (err) {
    console.error("Error fetching next awareness card:", err);
    res.status(500).json({ error: "Failed to fetch next awareness card" });
  }
}



// ============================================================
// 🔹 POST /api/quizzes/flashcards/:flashcardId/questions/by-rating
// → Fetch ONE question based on user’s self-rating (Difficulty Mapping)
// ============================================================
export async function getQuestionByRating(req: Request, res: Response) {
  try {
    const { flashcardId } = req.params;
    const { rating } = req.body; 
    
    // We don't need to pass sessionState here, but we check if rating is valid
    if (!flashcardId || typeof rating !== "number" || rating < 1 || rating > 5)
      return res.status(400).json({
        error: "flashcardId and a numeric rating (1–5) are required",
      });

    if (!mongoose.isValidObjectId(flashcardId))
      return res.status(400).json({ error: "Invalid flashcardId" });



    // --- Difficulty Mapping Logic ---
    let difficulty: "Easy" | "Medium" | "Hard" = "Medium";
    
    // Rating 4 or 5: Easy Question (User is confident)
    if (rating <= 2) difficulty = "Easy"; 
    
    // Rating 3: Medium Question (User is unsure/neutral)
    else if (rating === 3) difficulty = "Medium";
    
    // Rating 1 or 2: Hard Question (User lacks awareness)
    else if (rating >= 4) difficulty = "Hard";
    
    // --- End Mapping Logic ---

    const question = await Question.findOne({
      flashcardId: new mongoose.Types.ObjectId(flashcardId),
      difficulty,
    }).lean();

    if (!question)
      return res.status(404).json({
        error: `No ${difficulty} question found for this flashcard.`,
      });

    res.status(200).json({
      status: "QUESTION_PRESENTED",
      questionId: question._id,
      flashcardId,
      difficulty,
      text: question.text,
      options: question.options, // [Option A, Option B, Option C, Option D]
    });
  } catch (err) {
    console.error("Error fetching question:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
}


// ============================================================
// 🔹 POST /api/quizzes/questions/submit
// → Validate user’s answer, return feedback, and update state.
// ============================================================
export async function submitAnswer(req: Request, res: Response) {
  try {
    // Expecting sessionState and the answer from the client
    const { questionId, selectedOption, sessionState }: { questionId: string, selectedOption: string, sessionState: QuizSessionState } = req.body; 

    if (!questionId || !selectedOption || !sessionState) {
      return res.status(400).json({
        error: "questionId, selectedOption, and sessionState are required",
      });
    }

    if (!mongoose.isValidObjectId(questionId))
      return res.status(400).json({ error: "Invalid questionId" });

    const question = await Question.findById(questionId).lean();
    if (!question)
      return res.status(404).json({ error: "Question not found" });

 const indexToKey = ["OPTION A", "OPTION B", "OPTION C", "OPTION D"];
   

    // 1. Comparison
     const correct = question.key?.trim().toLowerCase() === indexToKey[Number(selectedOption)]?.trim().toLowerCase();

    // 2. State Update: Mark the flashcard as complete
    const flashcardIdStr = question.flashcardId.toString();
    if (!sessionState.completedFlashcardIds.includes(flashcardIdStr)) {
      sessionState.completedFlashcardIds.push(flashcardIdStr);
    }
    
    // 3. Return Feedback and Updated State
    res.status(200).json({
      sessionState, // Return updated state (includes completed flashcard ID)
      correct,
      correctOption: question.key,
      explanation: question.explanation || "No explanation provided.",
      // Instruct the frontend on the next step
      nextStep: "AWARENESS_CARD", 
    });
  } catch (err) {
    console.error("Error submitting answer:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
}


// ============================================================
// ❌ Deprecated/Removed Functions
// ============================================================

// The following functions are no longer necessary as their logic has been
// integrated into `startQuiz` and `getAwarenessCard` for state management:

// export async function getSubtopicsByTopic(req: Request, res: Response) {...} 
// export async function getFlashcardsBySubtopic(req: Request, res: Response) {...}

// NOTE: I've kept getFlashcard() below, though it might not be strictly needed 
// in this new flow, as its functionality is covered by startQuiz/getAwarenessCard.

/* ============================================================
   🔹 GET /api/quizzes/flashcards/:flashcardId
   → Returns a single flashcard (kept for utility, but likely unused)
============================================================ */
export async function getFlashcard(req: Request, res: Response) {
  // ... (Original logic for fetching a single flashcard)
  try {
    const { flashcardId } = req.params;

    if (!mongoose.isValidObjectId(flashcardId))
      return res.status(400).json({ error: "Invalid flashcardId" });

    const flashcard = await Flashcard.findById(
      flashcardId,
      "_id subtopicId question answer"
    ).lean();

    if (!flashcard)
      return res.status(404).json({ error: "Flashcard not found" });

    res.status(200).json({
      id: flashcard._id,
      subtopicId: flashcard.subtopicId,
      question: flashcard.question,
      answer: flashcard.answer,
    });
  } catch (err) {
    console.error("Error fetching flashcard:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
}