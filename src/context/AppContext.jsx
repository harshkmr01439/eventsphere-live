import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
} from 'react';
import {
  generateId,
  generateTicketId,
  getEventStats,
  getWaitlistPosition,
} from '../utils/helpers';
import {
  SEED_EVENTS,
  SEED_NOTIFICATIONS,
  SEED_REGISTRATIONS,
} from '../utils/seedData';

const STORAGE_KEYS = {
  EVENTS: 'eventsphere_events',
  REGISTRATIONS: 'eventsphere_registrations',
  NOTIFICATIONS: 'eventsphere_notifications',
  THEME: 'eventsphere_theme',
};

const INACTIVITY_LOCK_MS = 15 * 60 * 1000; // 15 minutes

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function getInitialState() {
  const events = loadFromStorage(STORAGE_KEYS.EVENTS, null);
  const registrations = loadFromStorage(STORAGE_KEYS.REGISTRATIONS, null);
  const notifications = loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, null);

  return {
    user: null,
    events: events ?? SEED_EVENTS,
    registrations: registrations ?? SEED_REGISTRATIONS,
    notifications: notifications ?? SEED_NOTIFICATIONS,
  };
}

const AppContext = createContext(null);

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_USER': {
      return { ...state, user: action.payload };
    }
    case 'LOGOUT': {
      return { ...state, user: null };
    }
    case 'ADD_REGISTRATION': {
      return {
        ...state,
        registrations: [action.payload.registration, ...state.registrations],
        notifications: action.payload.notification
          ? [action.payload.notification, ...state.notifications]
          : state.notifications,
      };
    }
    case 'ATTACH_TICKET_SIG': {
      const { registrationId, qrSig } = action.payload;
      return {
        ...state,
        registrations: state.registrations.map((r) =>
          r.id === registrationId ? { ...r, qrSig } : r
        ),
      };
    }
    case 'CANCEL_REGISTRATION': {
      const { registrationId, promotedId, notificationsToAdd } = action.payload;
      const updatedRegistrations = state.registrations.map((reg) => {
        if (reg.id === registrationId) {
          return {
            ...reg,
            status: 'Cancelled',
            cancelledAt: new Date().toISOString(),
          };
        }
        if (promotedId && reg.id === promotedId) {
          return {
            ...reg,
            status: 'Confirmed',
            promotedAt: new Date().toISOString(),
          };
        }
        return reg;
      });

      return {
        ...state,
        registrations: updatedRegistrations,
        notifications: [...notificationsToAdd, ...state.notifications],
      };
    }
    case 'CREATE_EVENT': {
      return {
        ...state,
        events: [action.payload, ...state.events],
      };
    }
    case 'UPDATE_EVENT': {
      const { updatedEvent, notificationsToAdd } = action.payload;
      return {
        ...state,
        events: state.events.map((evt) =>
          evt.id === updatedEvent.id ? updatedEvent : evt
        ),
        notifications: [...notificationsToAdd, ...state.notifications],
      };
    }
    case 'DELETE_EVENT': {
      const eventId = action.payload;
      return {
        ...state,
        events: state.events.filter((evt) => evt.id !== eventId),
        registrations: state.registrations.filter(
          (reg) => reg.eventId !== eventId
        ),
      };
    }
    case 'CHECK_IN_TICKET': {
      const { registrationId, checkedInAt } = action.payload;
      return {
        ...state,
        registrations: state.registrations.map((reg) =>
          reg.id === registrationId
            ? { ...reg, status: 'Checked-in', checkedInAt }
            : reg
        ),
      };
    }
    case 'MARK_NOTIFICATION_READ': {
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.payload ? { ...n, read: true } : n
        ),
      };
    }
    case 'MARK_ALL_NOTIFICATIONS_READ': {
      const email = action.payload?.toLowerCase();
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.userEmail?.toLowerCase() === email ? { ...n, read: true } : n
        ),
      };
    }
    case 'RESET_DEMO_DATA': {
      return {
        ...state,
        events: SEED_EVENTS,
        registrations: SEED_REGISTRATIONS,
        notifications: SEED_NOTIFICATIONS,
      };
    }
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, undefined, getInitialState);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    } catch {
      return 'light';
    }
  });
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Hydrate authenticated session exclusively from signed HttpOnly server cookie
  useEffect(() => {
    let cancelled = false;
    async function hydrateSession() {
      try {
        const res = await fetch('/api/auth/session', {
          credentials: 'include',
        });
        const data = await res.json();
        if (!cancelled && data?.ok) {
          dispatch({ type: 'SET_USER', payload: data.user || null });
        }
      } catch {
        // Ignore network errors on initial session check
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    hydrateSession();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync non-auth app data (events, registrations, notifications) to localStorage
  useEffect(() => {
    try {
      // Remove legacy plaintext user key if present
      localStorage.removeItem('eventsphere_user');
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(state.events));
      localStorage.setItem(
        STORAGE_KEYS.REGISTRATIONS,
        JSON.stringify(state.registrations)
      );
      localStorage.setItem(
        STORAGE_KEYS.NOTIFICATIONS,
        JSON.stringify(state.notifications)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [state.events, state.registrations, state.notifications]);

  const lockOrganiserPortal = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/lock', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (data?.ok && data.user) {
        dispatch({ type: 'SET_USER', payload: data.user });
      }
    } catch {
      if (state.user) {
        dispatch({
          type: 'SET_USER',
          payload: { ...state.user, organiserVerified: false },
        });
      }
    }
  }, [state.user]);

  // Auto-lock Organiser session after 15 minutes of inactivity
  useEffect(() => {
    if (!state.user || state.user.role !== 'Organiser' || !state.user.organiserVerified) {
      return undefined;
    }

    let timer = setTimeout(() => {
      lockOrganiserPortal();
    }, INACTIVITY_LOCK_MS);

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        lockOrganiserPortal();
      }, INACTIVITY_LOCK_MS);
    };

    const eventsList = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    eventsList.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      clearTimeout(timer);
      eventsList.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [state.user, lockOrganiserPortal]);

  const login = async ({ name, email, role, pin }) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, role, pin }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        return {
          ok: false,
          message: data?.message || 'Authentication failed.',
          retryAfter: data?.retryAfter,
        };
      }
      dispatch({ type: 'SET_USER', payload: data.user });
      return { ok: true, user: data.user };
    } catch {
      return { ok: false, message: 'Network error reaching authentication server.' };
    }
  };

  const verifyOrganiserPin = async (pin) => {
    try {
      const res = await fetch('/api/auth/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        return {
          ok: false,
          message: data?.message || 'Incorrect Security PIN.',
          retryAfter: data?.retryAfter,
        };
      }
      dispatch({ type: 'SET_USER', payload: data.user });
      return { ok: true };
    } catch {
      return { ok: false, message: 'Network error verifying Security PIN.' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Clear local state regardless
    }
    dispatch({ type: 'LOGOUT' });
  };

  const registerForEvent = (eventId, overrideAttendee = null) => {
    const attendeeName = (overrideAttendee?.name || state.user?.name || '').trim();
    const attendeeEmail = (overrideAttendee?.email || state.user?.email || '')
      .trim()
      .toLowerCase();

    if (!attendeeName || !attendeeEmail) {
      return { ok: false, message: 'Please enter your name and email to register.' };
    }
    const event = state.events.find((e) => e.id === eventId);
    if (!event) {
      return { ok: false, message: 'Event not found.' };
    }

    const existingActive = state.registrations.find(
      (r) =>
        r.eventId === eventId &&
        r.email.toLowerCase() === attendeeEmail &&
        r.status !== 'Cancelled'
    );

    if (existingActive) {
      return {
        ok: false,
        existingRegistration: existingActive,
        message: `You already have an active registration (${existingActive.status}) for this event.`,
      };
    }

    const stats = getEventStats(event, state.registrations);
    const status = stats.isFull ? 'Waitlisted' : 'Confirmed';
    const ticketId = generateTicketId();
    const regId = generateId('reg');
    const now = new Date().toISOString();

    const registration = {
      id: regId,
      eventId,
      ticketId,
      name: attendeeName,
      email: attendeeEmail,
      status,
      registeredAt: now,
    };

    const nextRegs = [registration, ...state.registrations];
    const waitlistPos =
      status === 'Waitlisted'
        ? getWaitlistPosition(regId, eventId, nextRegs)
        : null;

    const notification = {
      id: generateId('notif'),
      userEmail: attendeeEmail,
      title:
        status === 'Confirmed' ? 'Registration confirmed' : 'Joined waitlist',
      message:
        status === 'Confirmed'
          ? `Your ticket (${ticketId}) for ${event.title} is confirmed.`
          : `You are #${waitlistPos} on the waitlist for ${event.title}.`,
      type: status === 'Confirmed' ? 'success' : 'warning',
      createdAt: now,
      read: false,
    };

    dispatch({
      type: 'ADD_REGISTRATION',
      payload: { registration, notification },
    });

    // Asynchronously sign ticket QR payload on the server
    fetch('/api/tickets/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        ticketId,
        eventId,
        email: attendeeEmail,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.sig) {
          dispatch({
            type: 'ATTACH_TICKET_SIG',
            payload: { registrationId: regId, qrSig: d.sig },
          });
        }
      })
      .catch(() => {});

    return {
      ok: true,
      registration,
      waitlistPosition: waitlistPos,
      message:
        status === 'Confirmed'
          ? `Registration confirmed! Ticket ID: ${ticketId}`
          : `Event is full. You joined the waitlist at position #${waitlistPos}.`,
    };
  };

  const cancelRegistration = (registrationId) => {
    const target = state.registrations.find((r) => r.id === registrationId);
    if (!target) return { ok: false, message: 'Registration not found.' };
    if (target.status === 'Cancelled') {
      return { ok: false, message: 'Registration is already cancelled.' };
    }
    if (target.status === 'Checked-in') {
      return { ok: false, message: 'Checked-in tickets cannot be cancelled.' };
    }

    const event = state.events.find((e) => e.id === target.eventId);
    const eventTitle = event ? event.title : 'Event';
    const now = new Date().toISOString();
    const notificationsToAdd = [
      {
        id: generateId('notif'),
        userEmail: target.email,
        title: 'Registration cancelled',
        message: `Your registration (${target.ticketId}) for ${eventTitle} has been cancelled.`,
        type: 'info',
        createdAt: now,
        read: false,
      },
    ];

    let promotedId = null;
    let promotedUser = null;

    if (target.status === 'Confirmed') {
      const nextWaitlisted = state.registrations
        .filter((r) => r.eventId === target.eventId && r.status === 'Waitlisted')
        .sort((a, b) => new Date(a.registeredAt) - new Date(b.registeredAt))[0];

      if (nextWaitlisted) {
        promotedId = nextWaitlisted.id;
        promotedUser = nextWaitlisted;
        notificationsToAdd.push({
          id: generateId('notif'),
          userEmail: nextWaitlisted.email,
          title: "You've been promoted from the waitlist",
          message: `A seat opened up! Your registration (${nextWaitlisted.ticketId}) for ${eventTitle} is now Confirmed.`,
          type: 'success',
          createdAt: now,
          read: false,
        });
      }
    }

    dispatch({
      type: 'CANCEL_REGISTRATION',
      payload: { registrationId, promotedId, notificationsToAdd },
    });

    return {
      ok: true,
      promotedUser,
      message: promotedUser
        ? `Registration cancelled. ${promotedUser.name} was automatically promoted from the waitlist.`
        : 'Registration cancelled.',
    };
  };

  const createEvent = (eventData) => {
    const newEvent = {
      ...eventData,
      id: generateId('evt'),
      capacity: Number(eventData.capacity),
      organiserName: state.user?.name || 'Organiser',
      organiserEmail: state.user?.email || 'organiser@eventsphere.io',
      schedule: eventData.schedule?.length
        ? eventData.schedule
        : [
            {
              time: eventData.startTime,
              title: 'Main Event Session',
            },
          ],
    };
    dispatch({ type: 'CREATE_EVENT', payload: newEvent });
    return newEvent;
  };

  const updateEvent = (eventId, updates) => {
    const existing = state.events.find((e) => e.id === eventId);
    if (!existing) return null;

    const updatedEvent = {
      ...existing,
      ...updates,
      capacity: Number(updates.capacity ?? existing.capacity),
    };

    const activeRegs = state.registrations.filter(
      (r) => r.eventId === eventId && r.status !== 'Cancelled'
    );
    const uniqueEmails = [
      ...new Set(activeRegs.map((r) => r.email.toLowerCase())),
    ];
    const now = new Date().toISOString();

    const notificationsToAdd = uniqueEmails.map((email) => ({
      id: generateId('notif'),
      userEmail: email,
      title: 'Event details changed',
      message: `${updatedEvent.title} has been updated by the organiser. Please review the latest schedule and venue details.`,
      type: 'info',
      createdAt: now,
      read: false,
    }));

    dispatch({
      type: 'UPDATE_EVENT',
      payload: { updatedEvent, notificationsToAdd },
    });

    return { updatedEvent, notifiedCount: uniqueEmails.length };
  };

  const deleteEvent = (eventId) => {
    dispatch({ type: 'DELETE_EVENT', payload: eventId });
    addToast('Event deleted.', 'info');
  };

  const resetDemoData = () => {
    dispatch({ type: 'RESET_DEMO_DATA' });
    addToast('Demo data restored to initial 8 events & sample registrations.', 'success');
  };

  const checkInByTicketId = async (rawInput) => {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) {
      return { ok: false, message: 'Please enter or paste a Ticket ID or QR JSON.' };
    }

    let code = trimmed.toUpperCase();
    let qrPayload = null;

    if (trimmed.startsWith('{')) {
      try {
        qrPayload = JSON.parse(trimmed);
        code = String(qrPayload.ticketId || '').trim().toUpperCase();
      } catch {
        return { ok: false, message: 'Invalid QR JSON payload.' };
      }
    }

    const reg = state.registrations.find(
      (r) => r.ticketId.toUpperCase() === code
    );
    if (!reg) {
      return {
        ok: false,
        message: `No ticket found matching "${code}". Please verify the ID.`,
      };
    }

    const event = state.events.find((e) => e.id === reg.eventId);

    if (reg.status === 'Cancelled') {
      return {
        ok: false,
        message: `Ticket ${reg.ticketId} (${reg.name}) was cancelled and cannot be checked in.`,
        registration: reg,
        event,
      };
    }

    if (reg.status === 'Waitlisted') {
      return {
        ok: false,
        message: `Ticket ${reg.ticketId} (${reg.name}) is currently on the waitlist, not confirmed.`,
        registration: reg,
        event,
      };
    }

    if (reg.status === 'Checked-in') {
      return {
        ok: false,
        message: `Ticket ${reg.ticketId} (${reg.name}) is already checked in.`,
        registration: reg,
        event,
      };
    }

    // Server-side verification of Organiser session + QR signature (if QR JSON provided)
    try {
      const verifyRes = await fetch('/api/tickets/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ticketId: reg.ticketId,
          eventId: qrPayload?.eventId || reg.eventId,
          email: qrPayload?.email || reg.email,
          sig: qrPayload?.sig,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData?.ok) {
        return {
          ok: false,
          message: verifyData?.message || 'Server ticket verification failed.',
          registration: reg,
          event,
        };
      }
    } catch {
      return {
        ok: false,
        message: 'Could not reach server to verify check-in.',
      };
    }

    const checkedInAt = new Date().toISOString();
    dispatch({
      type: 'CHECK_IN_TICKET',
      payload: { registrationId: reg.id, checkedInAt },
    });

    return {
      ok: true,
      message: `Check-in successful for ${reg.name} (${reg.ticketId})!`,
      registration: { ...reg, status: 'Checked-in', checkedInAt },
      event,
    };
  };

  const markNotificationRead = (id) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id });
  };

  const markAllNotificationsRead = () => {
    if (!state.user) return;
    dispatch({
      type: 'MARK_ALL_NOTIFICATIONS_READ',
      payload: state.user.email,
    });
  };

  const userNotifications = state.user
    ? state.notifications.filter(
        (n) => n.userEmail?.toLowerCase() === state.user.email.toLowerCase()
      )
    : [];

  return (
    <AppContext.Provider
      value={{
        user: state.user,
        authLoading,
        theme,
        toggleTheme,
        toasts,
        addToast,
        dismissToast,
        events: state.events,
        registrations: state.registrations,
        notifications: userNotifications,
        login,
        verifyOrganiserPin,
        lockOrganiserPortal,
        logout,
        registerForEvent,
        cancelRegistration,
        createEvent,
        updateEvent,
        deleteEvent,
        resetDemoData,
        checkInByTicketId,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
