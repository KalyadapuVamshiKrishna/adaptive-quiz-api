import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import quizRoutes from "./routes/quizRoutes";

const app = express();
app.use(helmet());
const allowedOrigins = [
  "https://adaptive-quiz-yfya.vercel.app", // final production URL
  "https://adaptive-quiz-yfya-oy2n69obg-vamshis-projects-e1fca5c2.vercel.app", // preview
  "http://localhost:5173" // local testing
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    }
  })
);
app.use(express.json({ limit: "10kb" }));
app.use(morgan("dev"));

app.use("/api/quizzes", quizRoutes);

app.get("/", (req, res) => res.json({ ok: true }));

export default app;
