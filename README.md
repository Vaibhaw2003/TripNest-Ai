# TripNest AI — Your Personal Travel Guide 🌍✈️

**TripNest AI** is a modern, responsive, production-oriented full-stack web application that serves as an intelligent travel planning companion. It combines geolocation discovery, OpenStreetMap interactive maps, realistic Indian travel spots and accommodations, an AI travel assistant, day-by-day smart itinerary generation, and comprehensive travel budget estimation.

---

## 🌟 Key Features

1. **AI Travel Assistant**:
   - Natural language travel chatbot powered by OpenAI (with intelligent rule-based fallback when no API key is provided).
   - Tailored advice on itineraries, local cuisine, must-visit sights, and budget recommendations for India.
   - Grounded responses using place details and traveler constraints.

2. **Interactive Map & Geolocation Discovery**:
   - Geolocation API with explicit user permission and smooth fallback.
   - Interactive OpenStreetMap via Leaflet and React-Leaflet.
   - Categorized markers (Hotels, Restaurants, Attractions, Activities, Temples) with custom visual styling and popups.
   - Proximity and distance sorting using the Haversine formula.

3. **Hotels & Stays Discovery**:
   - Hotel finder with price level estimates, verified vs unverified reviews, and amenity filters (Wi-Fi, Swimming Pool, Dining, Parking).
   - Safe external booking partner links with security attributes (`rel="noopener noreferrer"`).
   - Transparent disclaimer noting that room prices and availability are estimates and must be confirmed on booking partner websites.

4. **Smart Itinerary Planner**:
   - Form-based trip planner with destination, start/end dates, group size, budget in INR, travel style, pace, and interests.
   - Day-by-day schedule with morning, afternoon, and evening activities.
   - Interactive editing: reorder activities, remove items, or add custom activities.
   - Save and manage itineraries under user profiles.

5. **Budget Planner & Cost Breakdown**:
   - Category-wise expense estimator (Accommodation, Food & Dining, Transportation, Sightseeing/Activities, Contingencies).
   - Visual progress bars and interactive CSS conic-gradient donut chart.
   - Clear visual flags for remaining vs. over-budget scenarios.

6. **User Accounts & Saved Trips**:
   - Local authentication using bcrypt password hashing and JWT token authorization.
   - Bookmark places and hotels to a personal favorites list.
   - View, edit, and delete saved trips and custom itineraries.
   - Safe graceful fallback when MongoDB is not running (memory demo store).

---

## 🏗️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router DOM v7, Axios, Lucide React, Leaflet, React Leaflet |
| **Backend** | Node.js, Express.js 5, MongoDB / Mongoose, Zod, Helmet, CORS, Express-Rate-Limit, Dotenv |
| **AI Integration** | OpenAI SDK with configurable LLM model and conversational fallback |
| **Testing** | Vitest, React Testing Library, Supertest, JSDOM |

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18.0.0 or higher recommended)
- npm (v9.0.0 or higher)
- Optional: MongoDB running locally at `mongodb://127.0.0.1:27017` (the app seamlessly falls back to demo in-memory storage if MongoDB is unavailable).
- Optional: OpenAI API Key (for live OpenAI chat; defaults to rule-based travel AI if not set).

---

### Installation

1. **Clone or navigate to the project directory**:
   ```bash
   cd "TripNest Ai"
   ```

2. **Install backend dependencies**:
   ```bash
   cd server
   npm install
   ```

3. **Install frontend dependencies**:
   ```bash
   cd ../client
   npm install --legacy-peer-deps
   ```

---

### Environment Configuration

#### Backend (`server/.env`):
Copy the example environment configuration:
```bash
cp server/.env.example server/.env
```
Default values:
```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/tripnest_ai
OPENAI_API_KEY=replace_with_your_key
OPENAI_MODEL=gpt-3.5-turbo
JWT_SECRET=tripnest_super_secret_jwt_key_2026
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

#### Frontend (`client/.env`):
```env
VITE_API_URL=http://localhost:5000/api/v1
```

---

### Running the Application

Open two terminal windows:

#### Terminal 1 — Start Backend Server:
```bash
cd server
npm run dev
```
*Server will start at: `http://localhost:5000`*

#### Terminal 2 — Start Frontend Client:
```bash
cd client
npm run dev
```
*Client application will start at: `http://localhost:5173`*

---

## 🧪 Running Tests

Both frontend and backend include automated test suites.

### Run Backend API Tests:
```bash
cd server
npm test
```
*Covers 23 tests: Health, Authentication, Place search, Nearby geolocation, AI responses, Itinerary generation, Trip CRUD, Bookmarking, and Validation.*

### Run Frontend Component Tests:
```bash
cd client
npx vitest run
```
*Covers 14 tests: Badges, Buttons, Inputs, Modals, Destination search, Permission triggers, Cards, Filters, Chat components, and Budget summaries.*

---

## 📡 REST API Reference (`/api/v1`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/health` | Server status and database health check | No |
| `POST` | `/auth/register` | Register new user account | No |
| `POST` | `/auth/login` | Login and receive JWT token | No |
| `GET` | `/auth/profile` | Fetch authenticated user profile | Yes |
| `GET` | `/places/nearby` | Find places near `lat`, `lng`, with `radius` & `category` | No |
| `GET` | `/places/search` | Search places by text `q` and `category` | No |
| `GET` | `/places/:id` | Get details for single place | No |
| `POST` | `/ai/chat` | Chat with AI travel assistant | No (Session ID) |
| `POST` | `/ai/itinerary` | Generate day-by-day itinerary | No |
| `POST` | `/ai/budget` | Calculate estimated category budget | No |
| `GET` | `/trips` | Get user's saved trips | Yes |
| `POST` | `/trips` | Create and save new trip | Yes |
| `GET` | `/trips/:id` | Get single saved trip | Yes |
| `PUT` | `/trips/:id` | Update trip itinerary/budget | Yes |
| `DELETE` | `/trips/:id` | Delete user trip | Yes |
| `GET` | `/saved-places` | Get user's bookmarked places | Yes |
| `POST` | `/saved-places` | Bookmark place | Yes |
| `DELETE` | `/saved-places/:id` | Remove bookmark | Yes |

---

## 🔒 Security & Reliability

- **Helmet**: Secures HTTP response headers.
- **CORS**: Whitelisted origins for trusted local and production origins.
- **Rate Limiting**: General endpoints capped at 100 requests per 15 mins; AI generation capped at 20 requests per 15 mins.
- **Input Validation**: Strongly typed schema validation using Zod for query, params, and body payloads.
- **Passwords**: Hashed with bcrypt (salt rounds = 10).
- **Graceful Fallback**: If external providers (OpenStreetMap, OpenAI, MongoDB) are offline or rate-limited, the application gracefully continues in demo mode without crashing.
