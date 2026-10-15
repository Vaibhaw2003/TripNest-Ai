import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required']
    },
    preferences: {
      budget: {
        type: Number,
        default: 50000
      },
      interests: {
        type: [String],
        default: []
      },
      travelStyle: {
        type: String,
        enum: ['budget', 'standard', 'luxury', 'backpacker'],
        default: 'standard'
      }
    }
  },
  {
    timestamps: true
  }
);

userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.passwordHash;
  return user;
};

export const User = mongoose.model('User', userSchema);
export default User;
