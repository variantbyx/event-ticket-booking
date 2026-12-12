import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EventsDashboard from './pages/EventsDashboard';
import MyBookingsPage from './pages/MyBookingsPage';

function ProtectedRoute({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}

function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/events" className="text-lg font-bold text-indigo-600">
          EventPass
        </Link>

        <nav className="flex items-center gap-5 text-sm">
          {user ? (
            <>
              <Link to="/events" className="text-slate-700 hover:text-indigo-600 font-medium">
                Events
              </Link>
              <Link to="/bookings" className="text-slate-700 hover:text-indigo-600 font-medium">
                My Bookings
              </Link>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                {user.name} ({user.role})
              </span>
              <button
                onClick={logout}
                className="text-slate-500 hover:text-red-600 font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-700 hover:text-indigo-600 font-medium">
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 text-slate-900">
          <Navbar />
          <main className="max-w-6xl mx-auto px-4 py-8">
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/events"
                element={
                  <ProtectedRoute>
                    <EventsDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/events" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}