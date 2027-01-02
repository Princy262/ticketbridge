import { Routes, Route, Link, Outlet } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import OrganizerLayout from './components/OrganizerLayout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import EventDetail from './pages/EventDetail';
import SeatSelection from './pages/SeatSelection';
import Checkout from './pages/Checkout';
import MyEvents from './pages/organizer/MyEvents';
import EventForm from './pages/organizer/EventForm';
import { MyBookings, GateScanner } from './pages/Placeholders';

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

      {/* Organizer area: green sidebar layout */}
      <Route element={<ProtectedRoute roles={['organizer']} />}>
        <Route element={<OrganizerLayout />}>
          <Route path="/organizer" element={<MyEvents />} />
          <Route path="/organizer/events/new" element={<EventForm key="new" />} />
          <Route path="/organizer/events/:id/edit" element={<EventForm key="edit" />} />
        </Route>
      </Route>

      {/* Everything else: navbar layout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/events/:id/seats" element={<SeatSelection />} />

        <Route element={<ProtectedRoute roles={['attendee']} />}>
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/checkout/:orderId" element={<Checkout />} />
        </Route>
        <Route element={<ProtectedRoute roles={['gate_staff']} />}>
          <Route path="/gate" element={<GateScanner />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}