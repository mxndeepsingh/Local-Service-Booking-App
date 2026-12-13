const ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
  SERVICE_BOY: 'service_boy',
};

const BOOKING_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  ASSIGNED: 'assigned',
  ACCEPTED: 'accepted',
  ON_THE_WAY: 'on_the_way',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  REJECTED: 'rejected',
};

/**
 * Valid status transition graph enforced server-side.
 * Maps current status -> { nextStatus: [allowedRoles] }
 */
const STATUS_TRANSITIONS = {
  pending: {
    confirmed: ['admin'],
    assigned: ['admin'],
    rejected: ['admin'],
    cancelled: ['customer', 'admin'],
  },
  confirmed: {
    assigned: ['admin'],
    cancelled: ['customer', 'admin'],
    rejected: ['admin'],
  },
  assigned: {
    accepted: ['service_boy'],
    rejected: ['service_boy', 'admin'],
    assigned: ['admin'], // allow reassign before acceptance
    cancelled: ['customer', 'admin'],
  },
  accepted: {
    on_the_way: ['service_boy'],
    cancelled: ['customer', 'admin'],
  },
  on_the_way: {
    in_progress: ['service_boy'],
    cancelled: ['admin'],
  },
  in_progress: {
    completed: ['service_boy', 'admin'],
    cancelled: ['admin'],
  },
  rejected: {
    assigned: ['admin'], // admin can reassign a service boy if previous rejected
    cancelled: ['customer', 'admin'],
  },
  completed: {},
  cancelled: {},
};

const STATUS_LABELS = {
  pending: 'Booking Placed',
  confirmed: 'Confirmed',
  assigned: 'Service Boy Assigned',
  accepted: 'Accepted',
  on_the_way: 'On The Way',
  in_progress: 'Work Started',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

module.exports = {
  ROLES,
  BOOKING_STATUS,
  STATUS_TRANSITIONS,
  STATUS_LABELS,
};
