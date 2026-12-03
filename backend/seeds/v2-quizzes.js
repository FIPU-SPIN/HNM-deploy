// Seeds the v2 `quizzes` collection used by the new Next.js frontend and
// optionally creates the first administrator.
//
//   npm run seed:v2
//
// Quizzes whose slug already exists are left alone, so edits made in the admin
// are never overwritten. Set ADMIN_EMAIL + ADMIN_PASSWORD (and optionally
// ADMIN_USERNAME) in .env to create an admin if none with that e-mail exists,
// and/or ADMIN_EMAILS to promote already registered users (see below).
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { Admin, User } = require("../mongoose-models");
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
  // ADMIN_EMAILS (comma separated, e.g. from the GitHub repository variable passed in by
  // .github/workflows/deploy.yml): registered users with these e-mails become admins.
  // The admin keeps the user's own password (its hash is copied), so no password is needed.
  const promote = (process.env.ADMIN_EMAILS || "")
    .split(/[,\s]+/)
    .map((e) => e.toLowerCase().trim())
    .filter(Boolean);
  for (const e of promote) {
    if (await Admin.exists({ email: e })) {
      console.log(`Admin ${e} već postoji.`);
      continue;
    }
    const user = await User.findOne({ email: e }).lean();
    if (!user) {
      console.log(`ADMIN_EMAILS: korisnik ${e} ne postoji – neka se prvo registrira na /register.`);
      continue;
    }
    let username = e;
    for (let i = 2; await Admin.exists({ username }); i++) username = `${e}-${i}`;
    await Admin.collection.insertOne({ username, email: e, password: user.password, role: "admin", createdAt: new Date(), updatedAt: new Date() });
    console.log(`ADMIN_EMAILS: ${e} je sada administrator.`);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
