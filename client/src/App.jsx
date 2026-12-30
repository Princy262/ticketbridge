import { Routes, Route, Link, Outlet } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import { MyBookings, OrganizerDashboard, GateScanner } from './pages/Placeholders';

// Pages inside this layout get the navbar. Login and sign-up have their own full-screen layout.
function MainLayout() {
  return (
    <div className="min-h-screen bg-base-100 text-base-content">
      <Navbar />
      <Outlet />
    </div>
  );
}

const NotFound = () => (
  <div className="space-y-3 p-16 text-center">
    <h1 className="text-2xl font-bold">Page not found</h1>
    <Link to="/" className="btn btn-primary btn-sm">Go home</Link>
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />

        <Route element={<ProtectedRoute roles={['attendee']} />}>
          <Route path="/bookings" element={<MyBookings />} />
        </Route>
        <Route element={<ProtectedRoute roles={['organizer']} />}>
          <Route path="/organizer" element={<OrganizerDashboard />} />
        </Route>
        <Route element={<ProtectedRoute roles={['gate_staff']} />}>
          <Route path="/gate" element={<GateScanner />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}