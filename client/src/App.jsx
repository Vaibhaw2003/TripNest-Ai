import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { ToastProvider } from './components/ui/Toast';
import { MainLayout } from './layouts/MainLayout';

import Home from './pages/Home';
import Explore from './pages/Explore';
import Hotels from './pages/Hotels';
import PlaceDetails from './pages/PlaceDetails';
import AITravelGuide from './pages/AITravelGuide';
import TripPlanner from './pages/TripPlanner';
import MyTrips from './pages/MyTrips';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

export function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Home />} />
                <Route path="explore" element={<Explore />} />
                <Route path="hotels" element={<Hotels />} />
                <Route path="places/:id" element={<PlaceDetails />} />
                <Route path="ai-guide" element={<AITravelGuide />} />
                <Route path="trip-planner" element={<TripPlanner />} />
                <Route path="my-trips" element={<MyTrips />} />
                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
