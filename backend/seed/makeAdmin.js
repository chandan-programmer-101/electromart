import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.js";

dotenv.config();

const run = async () => {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email) {
    console.error("Email do: npm run make-admin -- you@example.com");
    process.exit(1);
  }

  await connectDB();

  const user = await User.findOneAndUpdate(
    { email },
    { role: "admin" },
    { returnDocument: "after" }
  );

  if (!user) {
    console.error("Ye email registered nahi hai. Pehle is email se signup karo.");
  } else {
    console.log(`${user.email} ab admin hai`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run();