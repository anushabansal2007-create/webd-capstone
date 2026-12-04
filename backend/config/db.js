require('dns').setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');

// Connects Mongoose to MongoDB (local server or MongoDB Atlas) using MONGO_URI.
module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('Missing MONGO_URI. Copy .env.example to .env and set it.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
};
