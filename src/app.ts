import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import quizRoutes from "./routes/quizRoutes";

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use(morgan("dev"));

app.use("/api/quizzes", quizRoutes);

app.get("/", (req, res) => res.json({ ok: true }));

export default app;
