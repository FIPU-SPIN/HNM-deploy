require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { Admin } = require('./mongoose-models');

async function createAdmin() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI nije učitan. Provjeri da je .env u mapi iz koje pokrećeš skriptu.');
    }

    await mongoose.connect(process.env.MONGO_URI);

    // Dijagnostika: gdje se skripta zapravo spojila
    console.log('Host:     ', mongoose.connection.host);
    console.log('Baza:     ', mongoose.connection.name);
    console.log('Kolekcija:', Admin.collection.name);

    // No defaults: this repository is public, so credentials must come from the environment.
    const username = process.env.ADMIN_USERNAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (!username || !email || !password) {
      throw new Error('Postavi ADMIN_USERNAME, ADMIN_EMAIL i ADMIN_PASSWORD (u .env ili okruženju).');
    }

    const existing = await Admin.findOne({ $or: [{ username }, { email }] });

    if (existing) {
      console.log('Admin s tim usernameom ili emailom već postoji u ovoj bazi.');
      console.log('ID:', existing._id.toString());
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await Admin.create({
      username,
      email,
      password: hashedPassword,
      role: 'super_admin'
    });

    console.log('Novi administrator uspješno kreiran!');
    console.log('Username:', username);
    console.log('ID:', admin._id.toString());

    // Provjera da je zapis stvarno u bazi
    const total = await Admin.countDocuments();
    console.log('Ukupno admina u kolekciji:', total);
  } catch (error) {
    console.error('Greška:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();