import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Product from "../models/product.js";
import { mobileProducts } from "../productData/mobileProducts.js";
import { laptopProducts } from "../productData/laptopProducts.js";
import { audioProducts } from "../productData/audioProducts.js";
import { fridgeProducts } from "../productData/fridgeProducts.js";
import { tvProducts } from "../productData/tvProducts.js";

dotenv.config();

// Frontend ke product object ko database document me badalta hai
const toDoc = (p) => ({
  name: p.name,
  category: p.category,
  price: p.price,
  oldPrice: p.oldPrice || 0,
  rating: p.rating,
  reviews: p.reviews,
  image: p.image,
  badge: p.badge || "",
  specs: p.specs || {},
});

const run = async () => {
  await connectDB();

  const docs = [
    ...mobileProducts,
    ...laptopProducts,
    ...audioProducts,
    ...fridgeProducts,
    ...tvProducts,
  ].map(toDoc);

  // Purane products hatao, phir sab naye daalo (dobara chalane par duplicate nahi banenge)
  await Product.deleteMany({});
  const inserted = await Product.insertMany(docs);

  console.log(`${inserted.length} products database me save ho gaye`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});