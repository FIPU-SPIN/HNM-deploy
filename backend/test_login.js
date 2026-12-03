require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { Admin } = require('./mongoose-models');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Baza:', mongoose.connection.name);

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('Postavi ADMIN_EMAIL i ADMIN_PASSWORD (u .env ili okruženju).');
    return mongoose.disconnect();
  }
  const admin = await Admin.findOne({ email: email.toLowerCase() });
  if (!admin) return console.log('Admin NIJE nađen u ovoj bazi');

  console.log('Email u bazi:', admin.email);
  console.log('Username u bazi:', admin.username);
  console.log('Duljina hasha:', admin.password.length, '(treba biti 60)');
  console.log('Lozinka odgovara:', await bcrypt.compare(password, admin.password));

  await mongoose.disconnect();
})();