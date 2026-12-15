import mongoose, { Schema } from 'mongoose';

export interface UserAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export type UserRole = 'customer' | 'admin';

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  address: UserAddress;
  createdAt: string;
}

export interface SafeUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  address: UserAddress;
  createdAt: string;
}

const addressSchema = new Schema(
  {
    street: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    postalCode: { type: String, default: '', trim: true },
    country: { type: String, default: 'United States', trim: true },
    phone: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['customer', 'admin'],
      default: 'customer',
      index: true,
    },
    address: {
      type: addressSchema,
      default: () => ({
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
        phone: '',
      }),
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const UserModel =
  mongoose.models.User || mongoose.model('User', userSchema);
