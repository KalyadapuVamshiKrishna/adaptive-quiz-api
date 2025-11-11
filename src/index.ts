import "dotenv/config";
import app from "./app";
import { connectDb } from "./config/db";

const PORT = process.env.PORT || 4000;

async function start() {
  await connectDb(process.env.MONGODB_URI || "mongodb://localhost:27017/adaptive_quiz");
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start().catch(err => {
  console.error(err);
  process.exit(1);
});
