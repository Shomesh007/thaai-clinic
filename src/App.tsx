import React, { useState, useEffect } from 'react';
import { MobileFrame } from './components/MobileFrame';
import { BottomNav } from './components/BottomNav';
import { WelcomeScreen } from './components/WelcomeScreen';
import { HomeScreen } from './components/HomeScreen';
import { ServicesScreen } from './components/ServicesScreen';
import { BookAppointmentScreen } from './components/BookAppointmentScreen';
import { AppointmentsScreen } from './components/AppointmentsScreen';
import { HealthRecordsScreen } from './components/HealthRecordsScreen';
import { HealthTipsScreen } from './components/HealthTipsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ClinicInfoScreen } from './components/ClinicInfoScreen';
import { ConsultNowScreen } from './components/ConsultNowScreen';
import { AboutDoctorScreen } from './components/AboutDoctorScreen';
import { AdminScreen } from './components/AdminScreen';
import { CreditsScreen } from './components/CreditsScreen';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { NotificationsDrawer } from './components/NotificationsDrawer';

import { TabType, Appointment, HealthRecord, HealthTip, NotificationItem } from './types';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_HEALTH_RECORDS,
  INITIAL_HEALTH_TIPS,
  INITIAL_NOTIFICATIONS,
} from './mockData';
import { loadList, loadValue, saveValue } from './lib/storage';
import { cancelAppointment } from './lib/appointments';

import { Phone, MessageCircle } from 'lucide-react';
import { preloadSplashImages, preloadRemainingImages } from './utils/preloadImages';

// ── URL ↔ TabType mapping ─────────────────────────────────────────────────
const PATH_TO_TAB: Record<string, TabType> = {
  '/':                 'home',
  '/home':             'home',
  '/services':         'services',
  '/appointments':     'appointments',
  '/book-appointment': 'book-appointment',
  '/health-tips':      'health-tips',
  '/health-records':   'health-records',
  '/clinic-info':      'clinic-info',
  '/consult-now':      'consult-now',
  '/about-doctor':     'about-doctor',
  '/profile':          'profile',
  '/welcome':          'welcome',
  '/admin':            'admin',
  '/credits':          'credits',
};

const TAB_TO_PATH: Record<TabType, string> = {
  'welcome':           '/',
  'home':              '/',
  'services':          '/services',
  'appointments':      '/appointments',
  'book-appointment':  '/book-appointment',
  'health-tips':       '/health-tips',
  'health-records':    '/health-records',
  'clinic-info':       '/clinic-info',
  'consult-now':       '/consult-now',
  'about-doctor':      '/about-doctor',
  'profile':           '/profile',
  'admin':             '/admin',
  'credits':           '/credits',
};

const TAB_META: Record<TabType, { title: string; description: string }> = {
  'admin':             { title: 'Clinic Admin - Thaai Clinic Karaikal', description: 'Protected clinic appointment management dashboard for Dr. Sakthimaindan Karthigeyan at Thaai Clinic, Karaikal.' },
  'welcome':           { title: 'Thaai Clinic Karaikal | Dr. Sakthimaindan', description: 'Welcome to Thaai Clinic, Karaikal. General physician Dr. Sakthimaindan Karthigeyan offering comprehensive family healthcare.' },
  'home':              { title: 'Thaai Clinic Karaikal | General Physician in Karaikal', description: 'Thaai Clinic Karaikal – General physician Dr. Sakthimaindan Karthigeyan offering fever treatment, diabetes care, child health & checkups.' },
  'services':          { title: 'Services – Thaai Clinic Karaikal | Child Health, Diabetes & More', description: 'Medical services at Thaai Clinic Karaikal: general consultations, diabetes care, child vaccination, fever treatment & health checkups.' },
  'appointments':      { title: 'My Appointments – Thaai Clinic Karaikal', description: 'View and manage your doctor appointments online at Thaai Clinic, Karaikal with Dr. Sakthimaindan Karthigeyan.' },
  'book-appointment':  { title: 'Book Appointment – Thaai Clinic Karaikal | Dr. Sakthimaindan', description: 'Book an online or walk-in appointment with Dr. Sakthimaindan Karthigeyan at Thaai Clinic, Karaikal. Call +91 86104 48427.' },
  'health-tips':       { title: 'Health Tips – Thaai Clinic Karaikal | Wellness & Nutrition', description: 'Read health & wellness advice from Dr. Sakthimaindan Karthigeyan on diabetes management, child care, and preventive health in Karaikal.' },
  'health-records':    { title: 'Health Records – Thaai Clinic Karaikal', description: 'Securely access and view your personal medical health records at Thaai Clinic Karaikal with Dr. Sakthimaindan.' },
  'clinic-info':       { title: 'Clinic Info – Thaai Clinic | 385 Bharathiyar Road, Karaikal', description: 'Thaai Clinic location, contact & timing info: 385 Bharathiyar Road, Kovil Pathu, Karaikal. Open 8AM–1PM & 5PM–11PM. Call +91 86104 48427.' },
  'consult-now':       { title: 'Consult Now – Thaai Clinic Karaikal', description: 'Get immediate medical consultation at Thaai Clinic Karaikal. Call or WhatsApp Dr. Sakthimaindan Karthigeyan at +91 86104 48427.' },
  'about-doctor':      { title: 'Dr. Sakthimaindan Karthigeyan – General Physician Karaikal | MBBS', description: 'About Dr. Sakthimaindan Karthigeyan (MBBS) – General Physician at Thaai Clinic Karaikal. Specialised in diabetes care, child health & family medicine.' },
  'profile':           { title: 'Profile – Thaai Clinic Karaikal', description: 'Manage your patient profile, personal details, and consultation preferences at Thaai Clinic Karaikal.' },
  'credits':           { title: 'Website Credits – Built by GSV, Web Developer in Karaikal', description: 'Thaai Clinic website designed and developed by GSV (builtbygsv.in), a web and software development studio in Karaikal, Puducherry.' },
};

/** Derive initial tab from browser URL path */
function getTabFromPath(): TabType {
  const path = window.location.pathname;
  return PATH_TO_TAB[path] ?? 'home';
}

/** Push a URL change to browser history */
function pushPath(tab: TabType) {
  const path = TAB_TO_PATH[tab] ?? '/';
  if (window.location.pathname !== path) {
    window.history.pushState({ tab }, '', path);
  }
}

/** Update <title>, canonical <link>, og tags, and meta description */
function updatePageMeta(tab: TabType) {
  const meta = TAB_META[tab];
  if (!meta) return;

  document.title = meta.title;

  const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (descEl) descEl.setAttribute('content', meta.description);

  const path = TAB_TO_PATH[tab] ?? '/';
  const canonical = `https://thaaiclinic.com${path === '/' ? '' : path}`;

  const linkEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (linkEl) linkEl.setAttribute('href', canonical);

  const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute('content', canonical);

  const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', meta.title);

  const ogDesc = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', meta.description);

  const twTitle = document.querySelector<HTMLMetaElement>('meta[name="twitter:title"]');
  if (twTitle) twTitle.setAttribute('content', meta.title);

  const twDesc = document.querySelector<HTMLMetaElement>('meta[name="twitter:description"]');
  if (twDesc) twDesc.setAttribute('content', meta.description);
}

export default function App() {
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const [activeTab, setActiveTabState] = useState<TabType>(() => {
    const fromUrl = getTabFromPath();
    // Show welcome screen for first-time visitors arriving at root
    const hasVisited = loadValue('thaai_visited');
    if (!hasVisited && (fromUrl === 'home' || fromUrl === 'welcome')) {
      return 'welcome';
    }
    return fromUrl === 'welcome' ? 'welcome' : fromUrl;
  });

  /** Wrapped setter: updates state + URL + meta atomically */
  const setActiveTab = (tab: TabType) => {
    setActiveTabState(tab);
    pushPath(tab);
    updatePageMeta(tab);
    if (tab !== 'welcome') {
      saveValue('thaai_visited', '1');
    }
    // Leaving the booking page abandons a reschedule.
    if (tab !== 'book-appointment') setReschedulingId(null);
  };

  // Sync URL & meta on first render and handle staged image preloading
  useEffect(() => {
    updatePageMeta(activeTab);
    const path = TAB_TO_PATH[activeTab] ?? '/';
    if (window.location.pathname !== path) {
      window.history.replaceState({ tab: activeTab }, '', path);
    }

    const minDelay = new Promise((resolve) => setTimeout(resolve, 350));
    Promise.all([preloadSplashImages(), minDelay])
      .then(() => {
        setIsInitialLoading(false);
        void preloadRemainingImages();
      })
      .catch(() => {
        setIsInitialLoading(false);
        void preloadRemainingImages();
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle browser Back / Forward button
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const tab: TabType = e.state?.tab ?? getTabFromPath();
      setActiveTabState(tab);
      updatePageMeta(tab);
      if (tab !== 'book-appointment') setReschedulingId(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // ── Persisted State ───────────────────────────────────────────────────
  // Saved on this phone only. loadList also drops demo entries from older versions.
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    loadList('thaai_appointments', INITIAL_APPOINTMENTS),
  );
  const [records, setRecords] = useState<HealthRecord[]>(() => loadList('thaai_records', INITIAL_HEALTH_RECORDS));
  const [tips, setTips] = useState<HealthTip[]>(() => loadList('thaai_tips', INITIAL_HEALTH_TIPS));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadList('thaai_notifications', INITIAL_NOTIFICATIONS),
  );
  // The booking being replaced while the patient picks a new time.
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  useEffect(() => { saveValue('thaai_appointments', appointments); }, [appointments]);
  useEffect(() => { saveValue('thaai_records', records); }, [records]);
  useEffect(() => { saveValue('thaai_tips', tips); }, [tips]);
  useEffect(() => { saveValue('thaai_notifications', notifications); }, [notifications]);

  // ── Derived ───────────────────────────────────────────────────────────
  const upcomingAppointment = appointments.find((a) => a.status === 'upcoming');
  const reschedulingAppointment = appointments.find((a) => a.id === reschedulingId) ?? null;
  // The patient's own details from their latest booking on this phone, if any.
  const lastPatient = appointments[0] ? { name: appointments[0].patientName, phone: appointments[0].patientPhone } : null;

  const markCancelled = (id: string) =>
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' as const } : a)));

  /**
   * Cancels a booking on the server (freeing the slot), then marks it cancelled
   * here. A booking the clinic no longer has active is marked cancelled too.
   * Returns an error message, or null on success.
   */
  const cancelOnServer = async (appt: Appointment): Promise<string | null> => {
    try {
      await cancelAppointment(appt.id, appt.patientPhone);
      markCancelled(appt.id);
      return null;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Could not cancel this booking.';
      if (/no longer active/i.test(message)) {
        markCancelled(appt.id);
        return null;
      }
      return message;
    }
  };

  // ── Handlers ──────────────────────────────────────────────────────────
  const handleAppointmentBooked = (newAppt: Appointment) => {
    setAppointments((prev) => [newAppt, ...prev]);
    // Rescheduling: the new time is booked, so release the old one.
    const old = reschedulingAppointment;
    setReschedulingId(null);
    if (old) {
      void cancelOnServer(old).then((error) => {
        if (error) {
          window.alert(
            `Your new time is booked, but we couldn't cancel your earlier booking on ${old.date} at ${old.time}: ${error} Please call the clinic on +91 86104 48427 to cancel it.`,
          );
        }
      });
    }
    const newNotif: NotificationItem = {
      id: `NOTIF-${Date.now()}`,
      title: 'Appointment Booked Successfully',
      message: `Your appointment with Dr. Sakthimaindan is confirmed for ${newAppt.date} at ${newAppt.time}.`,
      time: 'Just now',
      read: false,
      type: 'appointment',
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handleCancelAppointment = async (id: string) => {
    const appt = appointments.find((a) => a.id === id);
    if (!appt) return;
    if (!window.confirm(`Cancel your appointment on ${appt.date} at ${appt.time}? The time will be freed for other patients.`)) return;
    const error = await cancelOnServer(appt);
    if (error) window.alert(`${error} You can also call the clinic on +91 86104 48427 to cancel.`);
  };

  const handleRescheduleAppointment = (id: string) => {
    setActiveTab('book-appointment');
    setReschedulingId(id);
  };

  const handleAddRecord = (newRec: HealthRecord) => {
    setRecords((prev) => [newRec, ...prev]);
  };

  const handleToggleLikeTip = (id: string) => {
    setTips((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const isLiked = !t.isLiked;
          return { ...t, isLiked, likes: isLiked ? t.likes + 1 : t.likes - 1 };
        }
        return t;
      })
    );
  };

  const handleMarkAllNotifsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  if (isInitialLoading) {
    return (
      <MobileFrame>
        <div className="flex-1 flex flex-col items-center justify-center bg-gradient-to-b from-[#FFE6F0] via-[#FFF0F6] to-[#FFF8FA] p-6 text-center select-none">
          <div className="loader"></div>
        </div>
      </MobileFrame>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <MobileFrame>
      {/* Semantic Main Content Area */}
      <main
        role="main"
        aria-label="Thaai Clinic Karaikal - General Physician Dr. Sakthimaindan"
        className="flex-1 flex flex-col min-h-0 overflow-hidden"
      >
        <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          className="flex-1 flex flex-col min-h-0"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.14, ease: 'easeIn' } }}
        >
        {activeTab === 'welcome' && (
          <WelcomeScreen
            onGetStarted={() => setActiveTab('home')}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'home' && (
          <HomeScreen
            upcomingAppointment={upcomingAppointment}
            setActiveTab={setActiveTab}
            onOpenNotifications={() => setShowNotifications(true)}
            onOpenWhatsApp={() => setShowWhatsAppModal(true)}
            onOpenCall={() => setShowCallModal(true)}
            unreadCount={unreadNotifCount}
          />
        )}

        {activeTab === 'services' && (
          <ServicesScreen
            onBack={() => setActiveTab('home')}
            onContactClinic={() => setShowCallModal(true)}
            onBookAppointment={() => setActiveTab('book-appointment')}
          />
        )}

        {activeTab === 'book-appointment' && (
          <BookAppointmentScreen
            onBack={() => setActiveTab('home')}
            onAppointmentBooked={handleAppointmentBooked}
            rescheduling={reschedulingAppointment}
            defaultPatient={lastPatient}
          />
        )}

        {activeTab === 'appointments' && (
          <AppointmentsScreen
            appointments={appointments}
            setActiveTab={setActiveTab}
            onCancelAppointment={handleCancelAppointment}
            onRescheduleAppointment={handleRescheduleAppointment}
          />
        )}

        {activeTab === 'health-records' && (
          <HealthRecordsScreen
            records={records}
            setActiveTab={setActiveTab}
            onAddRecord={handleAddRecord}
          />
        )}

        {activeTab === 'health-tips' && (
          <HealthTipsScreen
            tips={tips}
            setActiveTab={setActiveTab}
            onToggleLike={handleToggleLikeTip}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileScreen
            patient={lastPatient}
            setActiveTab={setActiveTab}
            onOpenCall={() => setShowCallModal(true)}
            onOpenWhatsApp={() => setShowWhatsAppModal(true)}
          />
        )}

        {activeTab === 'clinic-info' && (
          <ClinicInfoScreen
            setActiveTab={setActiveTab}
            onOpenCall={() => setShowCallModal(true)}
            onOpenWhatsApp={() => setShowWhatsAppModal(true)}
          />
        )}

        {activeTab === 'consult-now' && (
          <ConsultNowScreen
            setActiveTab={setActiveTab}
            onOpenCall={() => setShowCallModal(true)}
            onOpenWhatsApp={() => setShowWhatsAppModal(true)}
          />
        )}

        {activeTab === 'about-doctor' && (
          <AboutDoctorScreen
            setActiveTab={setActiveTab}
            onOpenNotifications={() => setShowNotifications(true)}
            onOpenCall={() => setShowCallModal(true)}
            onOpenWhatsApp={() => setShowWhatsAppModal(true)}
            unreadCount={unreadNotifCount}
          />
        )}

        {activeTab === 'admin' && <AdminScreen />}

        {activeTab === 'credits' && <CreditsScreen setActiveTab={setActiveTab} />}
        </motion.div>
        </AnimatePresence>
      </main>

      {/* Global Bottom Navigation (Hidden on Welcome Screen) */}
      {activeTab !== 'welcome' && activeTab !== 'admin' && (
        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      )}

      {/* Slide-over Notifications */}
      {showNotifications && (
        <NotificationsDrawer
          notifications={notifications}
          onClose={() => setShowNotifications(false)}
          onMarkAllAsRead={handleMarkAllNotifsRead}
        />
      )}

      {/* Call Dialog Modal */}
      <AnimatePresence>
      {showCallModal && (
        <motion.div
          key="showCallModal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowCallModal(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 420, damping: 30 } }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-3xl p-6 max-w-[340px] w-full text-center space-y-4 shadow-2xl"
          >
            <div className="w-14 h-14 bg-pink-100 text-pink-600 rounded-full flex items-center justify-center mx-auto">
              <Phone className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-base">Call Thaai Clinic</h3>
              <p className="text-xs text-pink-600 font-bold mt-1">+91 86104 48427</p>
              <p className="text-[11px] text-gray-500 mt-1">
                385, Bharathiyar Road, Kovil Pathu, Karaikal
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowCallModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-3 rounded-2xl text-xs"
              >
                Cancel
              </button>
              <a
                href="tel:+918610448427"
                className="flex-1 bg-pink-600 hover:bg-pink-700 text-white font-bold py-3 rounded-2xl text-xs shadow-md shadow-pink-200 flex items-center justify-center gap-1"
              >
                Call Now
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* WhatsApp Dialog Modal */}
      <AnimatePresence>
      {showWhatsAppModal && (
        <motion.div
          key="showWhatsAppModal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowWhatsAppModal(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 420, damping: 30 } }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-3xl p-6 max-w-[340px] w-full text-center space-y-4 shadow-2xl"
          >
            <div className="w-14 h-14 bg-[#25D366]/20 text-[#25D366] rounded-full flex items-center justify-center mx-auto">
              <MessageCircle className="w-8 h-8 fill-[#25D366] stroke-none" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-base">WhatsApp Consultation</h3>
              <p className="text-xs text-emerald-600 font-bold mt-1">+91 86104 48427</p>
              <p className="text-[11px] text-gray-500 mt-1">
                Send queries, book appointments, or send lab reports directly to doctor.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowWhatsAppModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-3 rounded-2xl text-xs"
              >
                Close
              </button>
              <a
                href="https://wa.me/918610448427?text=Hello%20Thaai%20Clinic,%20I%20would%20like%20to%20inquire%20about%20consultation"
                target="_blank"
                rel="noreferrer"
                className="flex-1 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold py-3 rounded-2xl text-xs shadow-md shadow-emerald-200 flex items-center justify-center gap-1"
              >
                Open WhatsApp
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </MobileFrame>
    </MotionConfig>
  );
}
