import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    description: {
      type: String,
      default: ''
    },
    duration: {
      type: String,
      default: ''
    },
    estimatedCost: {
      type: Number,
      default: 0
    },
    location: {
      type: String,
      default: ''
    },
    type: {
      type: String,
      default: 'sightseeing'
    }
  },
  { _id: false }
);

const dayItinerarySchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      required: true
    },
    date: {
      type: String,
      default: ''
    },
    morning: {
      type: [activitySchema],
      default: []
    },
    afternoon: {
      type: [activitySchema],
      default: []
    },
    evening: {
      type: [activitySchema],
      default: []
    }
  },
  { _id: false }
);

const budgetBreakdownSchema = new mongoose.Schema(
  {
    accommodation: {
      type: Number,
      default: 0
    },
    food: {
      type: Number,
      default: 0
    },
    transportation: {
      type: Number,
      default: 0
    },
    activities: {
      type: Number,
      default: 0
    },
    other: {
      type: Number,
      default: 0
    }
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      default: ''
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true
    },
    coordinates: {
      lat: {
        type: Number
      },
      lng: {
        type: Number
      }
    },
    startDate: {
      type: Date
    },
    endDate: {
      type: Date
    },
    travelers: {
      type: Number,
      default: 1,
      min: 1
    },
    budget: {
      type: Number
    },
    currency: {
      type: String,
      default: 'INR'
    },
    interests: {
      type: [String],
      default: []
    },
    itinerary: {
      type: [dayItinerarySchema],
      default: []
    },
    budgetBreakdown: {
      type: budgetBreakdownSchema,
      default: () => ({})
    },
    notes: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['draft', 'planned', 'completed'],
      default: 'draft'
    }
  },
  {
    timestamps: true
  }
);

export const Trip = mongoose.model('Trip', tripSchema);
export default Trip;
