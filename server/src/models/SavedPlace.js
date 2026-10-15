import mongoose from 'mongoose';

const savedPlaceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    provider: {
      type: String,
      default: 'demo'
    },
    providerPlaceId: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: [true, 'Place name is required'],
      trim: true
    },
    category: {
      type: String,
      default: 'attraction'
    },
    coordinates: {
      lat: {
        type: Number
      },
      lng: {
        type: Number
      }
    },
    address: {
      type: String,
      default: ''
    },
    externalUrl: {
      type: String,
      default: ''
    },
    imageUrl: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

savedPlaceSchema.index({ userId: 1, providerPlaceId: 1 }, { unique: true });

export const SavedPlace = mongoose.model('SavedPlace', savedPlaceSchema);
export default SavedPlace;
