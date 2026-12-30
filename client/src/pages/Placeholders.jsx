/* eslint-disable react/prop-types */
// TEMPORARY pages so each role has somewhere to land. We replace them one by one.
const Box = ({ title, children }) => (
  <div className="max-w-3xl mx-auto p-6">
    <h1 className="text-2xl font-bold mb-2">{title}</h1>
    <p>{children}</p>
  </div>
);

export const MyBookings = () => <Box title="My bookings">Your tickets will appear here.</Box>;
export const OrganizerDashboard = () => <Box title="Organizer dashboard">Your events and sales will appear here.</Box>;
export const GateScanner = () => <Box title="Gate check-in">The ticket scanner will appear here.</Box>;