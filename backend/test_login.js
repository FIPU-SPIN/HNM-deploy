require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { Admin } = require('./mongoose-models');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Baza:', mongoose.connection.name);

  const admin = await Admin.findOne({ email: /superadmin@admin\.com/i });
  if (!admin) return console.log('Admin NIJE nađen u ovoj bazi');

  console.log('Email u bazi:', admin.email);
  console.log('Username u bazi:', admin.username);
  console.log('Duljina hasha:', admin.password.length, '(treba biti 60)');
  console.log('Lozinka odgovara:', await bcrypt.compare('TajnaLozinkaZaAdmina', admin.password));

  await mongoose.disconnect();
})();