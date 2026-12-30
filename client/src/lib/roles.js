// Which DaisyUI theme each role gets (themes are defined in index.css)
export const themeForRole = {
  attendee: 'attendee',
  organizer: 'organizer',
  gate_staff: 'gate',
};

// Where each role lands after login
export const homeForRole = {
  attendee: '/',
  organizer: '/organizer',
  gate_staff: '/gate',
};

export const roleLabel = {
  attendee: 'Attendee',
  organizer: 'Organizer',
  gate_staff: 'Gate staff',
};

// One-line description shown on the sign-up page
export const roleBlurb = {
  attendee: 'Browse events and book your seats.',
  organizer: 'Create events, design seating and track sales.',
  gate_staff: 'Scan tickets and verify entry at the gate.',
};