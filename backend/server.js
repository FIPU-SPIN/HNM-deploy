const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { connectDB } = require("./mongoose-models");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/task");
const adminRoutes = require("./routes/admin");
const quizRoutes = require("./routes/quiz");

const app = express(); 

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/audio", express.static(path.join(__dirname, "public/audio")));
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/quizRez", require("./routes/quizRez"));
// API for the new Next.js frontend (admin-editable quizzes), see v2/routes.js
app.use("/api/v2", require("./v2/routes"));


app.get("/", (req, res) => {
  res.send("Server radi");
});

connectDB(process.env.MONGO_URI);

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0",() => {
  console.log(`Server radi na portu ${PORT}`);
  console.log(`Audio dostupno na /audio`);
});