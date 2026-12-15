import mongoose, { Schema } from 'mongoose';

export interface CartItemRecord {
  _id: string;
  productId: string;
  quantity: number;
}

export interface CartRecord {
  _id: string;
  userId: string;
  items: CartItemRecord[];
  updatedAt: string;
}

const cartItemSchema = new Schema({
  productId: {
    type: Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
  },
});

const cartSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

export const CartModel =
  mongoose.models.Cart || mongoose.model('Cart', cartSchema);
