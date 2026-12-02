// Seeds the v2 `quizzes` collection used by the new Next.js frontend and
// optionally creates the first administrator.
//
//   npm run seed:v2
//
// Quizzes whose slug already exists are left alone, so edits made in the admin
// are never overwritten. Set ADMIN_EMAIL + ADMIN_PASSWORD (and optionally
// ADMIN_USERNAME) in .env to create an admin if none with that e-mail exists.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { Admin } = require("../mongoose-models");
const { Quiz } = require("../v2/models");
const { validateQuiz, pickQuiz } = require("../v2/validate");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "v2-quizzes.json"), "utf8"));
  let created = 0;
  for (const raw of seed) {
    const errors = validateQuiz(raw);
    if (errors.length) throw new Error(`${raw.slug}: ${errors.join(", ")}`);
    if (await Quiz.exists({ slug: raw.slug })) continue;
    await Quiz.create({ ...pickQuiz(raw), position: raw.position ?? 0 });
    created++;
  }
  console.log(`v2 kvizovi: ${created} uvezeno, ${seed.length - created} već postoji.`);

  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  if (email && process.env.ADMIN_PASSWORD) {
    if (await Admin.exists({ email })) console.log(`Admin ${email} već postoji.`);
    else {
      await Admin.create({
        username: process.env.ADMIN_USERNAME || email,
        email,
        password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10),
        role: "super_admin",
      });
      console.log(`Admin ${email} kreiran.`);
    }
  }
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
