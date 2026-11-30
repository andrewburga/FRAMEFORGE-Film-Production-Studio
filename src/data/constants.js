export const PROJECT_STATUSES = [
  'Development',
  'Pre-Production',
  'In Production',
  'Post-Production',
  'Completed',
  'On Hold',
];

export const GENRES = [
  'Neo-Noir Thriller',
  'Drama',
  'Sci-Fi',
  'Documentary',
  'Horror',
  'Comedy',
  'Action',
  'Mystery',
  'Short Film',
  'Experimental',
];

export const SCENE_STATUSES = [
  'Pending',
  'Scheduled',
  'In Progress',
  'Completed',
  'Reshoot Needed',
];

export const SHOT_TYPES = [
  'Extreme Wide Shot (EWS)',
  'Wide Shot (WS)',
  'Medium Shot (MS)',
  'Medium Close-Up (MCU)',
  'Close-Up (CU)',
  'Extreme Close-Up (ECU)',
  'Over-the-Shoulder (OTS)',
  'Point-of-View (POV)',
];

export const CAMERA_MOVEMENTS = [
  'Static',
  'Pan',
  'Tilt',
  'Dolly',
  'Tracking',
  'Crane',
  'Handheld',
];

export const CAMERA_ANGLES = [
  'Eye Level',
  'Low Angle',
  'High Angle',
  'Dutch / Canted',
  'Bird’s Eye',
  'Worm’s Eye',
  'Over-the-Shoulder',
];

export const SHOT_STATUSES = ['Planned', 'Ready', 'Shot', 'Approved', 'Needs Pickup'];

export const CREW_CATEGORIES = [
  'Actors',
  'Director',
  'Assistant Director',
  'Cinematographer',
  'Camera Operators',
  'Editors',
  'Sound Designers',
  'Production Assistants',
  'Costume Designers',
  'Other Crew',
];

export const AVAILABILITY_STATUSES = [
  'Available',
  'On Set',
  'Booked',
  'Unavailable',
];

export const CALENDAR_EVENT_TYPES = [
  { id: 'shooting', label: 'Shooting Day', color: '#e59a3c' },
  { id: 'rehearsal', label: 'Rehearsal', color: '#5b9bd5' },
  { id: 'meeting', label: 'Meeting', color: '#9d7cd8' },
  { id: 'equipment', label: 'Equipment Prep', color: '#4caf7c' },
  { id: 'deadline', label: 'Deadline', color: '#df5a55' },
];

export const BUDGET_CATEGORIES = [
  'Cast Payments',
  'Crew Payments',
  'Equipment Rental',
  'Location Expenses',
  'Transportation',
  'Food and Accommodation',
  'Costume and Makeup',
  'Props and Set Design',
  'Post-Production',
  'Miscellaneous',
];

export const ASSET_CATEGORIES = [
  'Props',
  'Costumes',
  'Locations',
  'Reference Images',
  'Equipment',
  'Production Documents',
];

export const STATUS_BADGE_MAP = {
  Development: 'badge-neutral',
  'Pre-Production': 'badge-info',
  'In Production': 'badge-amber',
  'Post-Production': 'badge-purple',
  Completed: 'badge-success',
  'On Hold': 'badge-danger',
  Pending: 'badge-neutral',
  Scheduled: 'badge-info',
  'In Progress': 'badge-amber',
  'Reshoot Needed': 'badge-danger',
  Planned: 'badge-neutral',
  Ready: 'badge-info',
  Shot: 'badge-amber',
  Approved: 'badge-success',
  'Needs Pickup': 'badge-danger',
  Available: 'badge-success',
  'On Set': 'badge-amber',
  Booked: 'badge-info',
  Unavailable: 'badge-danger',
};

export const CHART_COLORS = [
  '#e59a3c',
  '#c96d24',
  '#5b9bd5',
  '#4caf7c',
  '#9d7cd8',
  '#e5b84b',
  '#df5a55',
  '#45b3a8',
  '#d982b5',
  '#8c96a8',
];
