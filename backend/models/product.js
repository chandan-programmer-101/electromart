import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, lowercase: true, trim: true, index: true },
    price: { type: Number, required: true },
    oldPrice: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    reviews: { type: Number, default: 0 },
    image: { type: String, default: "" },
    badge: { type: String, default: "" },
    isDeal: { type: Boolean },
    // Specs ka format har category me alag hai (laptop: Processor, RAM... fridge: Capacity... )
    specs: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export default mongoose.model("Product", productSchema);