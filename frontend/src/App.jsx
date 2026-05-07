import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { AppProvider }  from "./context/AppContext";
import ProtectedRoute   from "./components/ProtectedRoute";

import Login        from "./pages/Login";
import Dashboard    from "./pages/Dashboard";
import Find_a_Ride  from "./pages/Find_a_Ride";
import Post_a_Ride  from "./pages/Post_a_Ride";
import My_Rides     from "./pages/My_Rides";
import Messages     from "./pages/Messages";

import AI_Match     from "./pages/AI_Match";
import Profile      from "./pages/Profile";
import Ride_Detail  from "./pages/Ride_Detail";

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppProvider>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Login />} />

            {/* Protected */}
            <Route path="/Dashboard"    element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/Find_a_Ride"  element={<ProtectedRoute><Find_a_Ride /></ProtectedRoute>} />
            <Route path="/Post_a_Ride"  element={<ProtectedRoute><Post_a_Ride /></ProtectedRoute>} />
            <Route path="/My_Rides"     element={<ProtectedRoute><My_Rides /></ProtectedRoute>} />
            <Route path="/Messages"     element={<ProtectedRoute><Messages /></ProtectedRoute>} />

            <Route path="/AI_Match"     element={<ProtectedRoute><AI_Match /></ProtectedRoute>} />
            <Route path="/Profile"      element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/Ride_Detail/:rideId" element={<ProtectedRoute><Ride_Detail /></ProtectedRoute>} />
            <Route path="/Ride_Detail"  element={<ProtectedRoute><Ride_Detail /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
