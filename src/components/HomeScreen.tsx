import React from 'react';
import { Bell } from 'lucide-react';
import { motion } from 'motion/react';
import { Appointment, TabType } from '../types';
import homeBg from '../assets/home-bg.png';
import drSakthiImage from '../assets/dr_sakthi_image.jpeg';
import { BuiltByBadge } from './ui/BuiltByBadge';
import { EASE_OUT, fadeUp, stagger } from './ui/Motion';
import { Kolam, KolamMark } from './ui/Kolam';
import { DayStrip, OpenStatusPill } from './ui/OpenStatus';

const TILES: { tab: TabType; label: string; note: string; cls: string; dot: string }[] = [
  { tab: 'consult-now', label: 'Consult now', note: 'Call or video', cls: 'bg-[#EAF4EE] text-[#1F5A41]', dot: 'bg-leaf' },
  { tab: 'appointments', label: 'My visits', note: 'Upcoming & past', cls: 'bg-white text-plum', dot: 'bg-rose' },
  { tab: 'health-tips', label: 'Health tips', note: 'From the doctor', cls: 'bg-[#FDF3DC] text-[#6B4A06]', dot: 'bg-turmeric' },
  { tab: 'health-records', label: 'Records', note: 'Reports & notes', cls: 'bg-[#F3E9EE] text-plum', dot: 'bg-plum' },
];

/** Upcoming visit as a calendar leaf: big date numeral, time in display type. */
const UpcomingCard: React.FC<{ appt: Appointment; onOpen: () => void }> = ({ appt, onOpen }) => {
  const d = appt.rawDate ? new Date(appt.rawDate + 'T00:00:00') : null;
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE_OUT }}
      onClick={onOpen}
      className="w-full text-left bg-white rounded-[28px] p-3 pr-4 flex items-center gap-4 shadow-[0_10px_30px_-18px_rgba(59,10,36,0.35)]"
    >
      <span className="w-[72px] shrink-0 rounded-[20px] bg-rose text-white text-center py-2.5">
        <span className="block text-[11px] font-semibold text-white/80">
          {d ? d.toLocaleDateString('en-IN', { month: 'short' }) : 'Next'}
        </span>
        <span className="block font-display text-[30px] font-bold leading-none mt-0.5">{d ? d.getDate() : '•'}</span>
        <span className="block text-[11px] font-semibold text-white/80 mt-0.5">
          {d ? d.toLocaleDateString('en-IN', { weekday: 'short' }) : ''}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-semibold text-plum/55">Your next visit</span>
        <span className="block font-display text-[22px] font-bold text-plum leading-tight tracking-[-0.01em]">{appt.time}</span>
        <span className="block text-[12px] text-plum/55 truncate">with {appt.doctorName}</span>
        <span className="inline-block mt-1.5 text-[12px] font-bold text-rose">View or reschedule →</span>
      </span>
    </motion.button>
  );
};

interface HomeScreenProps {
  upcomingAppointment?: Appointment;
  setActiveTab: (tab: TabType) => void;
  onOpenNotifications: () => void;
  onOpenWhatsApp: () => void;
  onOpenCall: () => void;
  unreadCount: number;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  upcomingAppointment,
  setActiveTab,
  onOpenNotifications,
  onOpenWhatsApp,
  onOpenCall,
  unreadCount,
}) => {
  return (
    <section
      aria-label="Thaai Clinic Karaikal Home"
      className="flex-1 overflow-y-auto pb-20 bg-no-repeat bg-local"
      style={{
        backgroundImage: `url(${homeBg})`,
        backgroundColor: '#FAF5F7',
        backgroundSize: '100% auto',
        backgroundPosition: 'center -40px',
        backgroundAttachment: 'local',
      }}
    >
      {/* BEGIN: Header Section (Positioned inside upper pink gradient region) */}
      <div className="relative text-white pt-7 pb-2 px-6">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setActiveTab('clinic-info')}
            className="flex flex-col gap-1 p-1 text-white hover:opacity-80 transition-opacity"
            aria-label="Menu"
          >
            <span className="w-5 h-0.5 bg-white rounded-full"></span>
            <span className="w-5 h-0.5 bg-white rounded-full"></span>
            <span className="w-3.5 h-0.5 bg-white rounded-full"></span>
          </button>

          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors backdrop-blur-xs"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5 text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-yellow-400 text-pink-950 text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center border-2 border-[#BE0055]">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Title and Subtitle */}
        <div className="space-y-1.5 max-w-[240px] ml-2 sm:ml-3">
          {/* SEO H1: Primary keyword included, visually styled as greeting */}
          <h1 className="font-display text-[34px] sm:text-4xl font-bold tracking-[-0.03em] leading-none text-white">
            Vanakkam
          </h1>
          <p className="sr-only">Thaai Clinic Karaikal — General Physician Dr. Sakthimaindan</p>
          <p className="text-white/80 text-[16px] font-medium leading-snug">
            How can we help<br />you today?
          </p>
        </div>
      </div>
      {/* END: Header Section */}

      <div className="px-5 mt-24 sm:mt-28 relative z-10 space-y-4 pb-4">
        {upcomingAppointment ? (
          <UpcomingCard appt={upcomingAppointment} onOpen={() => setActiveTab('appointments')} />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="bg-white rounded-[28px] p-4 shadow-[0_10px_30px_-18px_rgba(59,10,36,0.35)] relative overflow-hidden"
          >
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <img
                  src={drSakthiImage}
                  alt="Dr. Sakthimaindan Karthigeyan"
                  className="w-14 h-14 rounded-2xl object-cover ring-2 ring-blush"
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-[17px] font-bold text-plum tracking-[-0.01em] leading-tight">
                  Dr. Sakthimaindan Karthigeyan
                </h2>
                <p className="text-[12px] text-plum/55 mt-0.5">General physician · MBBS, CCH, CCPE, ACDM (UK)</p>
              </div>
            </div>
            <OpenStatusPill className="mt-3" />
            <div className="mt-3.5 flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setActiveTab('book-appointment')}
                className="flex-1 whitespace-nowrap bg-rose text-white font-bold py-2.5 rounded-2xl text-[13px] shadow-md shadow-rose/25"
              >
                Book a visit
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setActiveTab('about-doctor')}
                className="flex-1 whitespace-nowrap bg-blush text-plum font-bold py-2.5 rounded-2xl text-[13px]"
              >
                Meet the doctor
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Quick access: typographic bento, no clip-art */}
        <div>
          <h2 className="font-display text-[19px] font-bold text-plum tracking-[-0.02em] mb-3 px-1 flex items-center gap-1.5">
            <KolamMark className="w-4 h-4 text-rose" /> What do you need today?
          </h2>
          <motion.div variants={stagger(0.12, 0.06)} initial="hidden" animate="show" className="grid grid-cols-2 gap-2.5">
            <motion.button
              variants={fadeUp}
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveTab('book-appointment')}
              className="col-span-2 relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FF2D75] via-rose to-[#AD1457] text-white p-4 text-left min-h-[112px]"
            >
              <Kolam n={3} step={14} stroke="rgba(255,255,255,0.5)" dot="rgba(255,255,255,0.8)" className="absolute -right-10 -top-10 w-44 h-44 opacity-40" draw delay={0.3} />
              <span className="relative block text-[12px] font-semibold text-white/75">Takes under a minute</span>
              <span className="relative block font-display text-[24px] font-bold leading-[1.05] tracking-[-0.02em] mt-1">
                Book an
                <br />
                appointment
              </span>
              <span className="absolute right-4 bottom-4 w-9 h-9 rounded-full bg-white text-rose flex items-center justify-center font-bold text-lg" aria-hidden="true">
                →
              </span>
            </motion.button>
            {TILES.map((t) => (
              <motion.button
                key={t.tab}
                variants={fadeUp}
                whileTap={{ scale: 0.96 }}
                onClick={() => setActiveTab(t.tab)}
                className={`relative overflow-hidden rounded-[22px] p-3.5 text-left min-h-[96px] flex flex-col justify-between ${t.cls}`}
              >
                <span className="text-[11px] font-semibold opacity-70">{t.note}</span>
                <span className="font-display text-[17px] font-bold leading-[1.1] tracking-[-0.01em]">{t.label}</span>
                <span className={`absolute right-3 top-3 w-2 h-2 rounded-full ${t.dot}`} aria-hidden="true" />
              </motion.button>
            ))}
          </motion.div>
        </div>

        {/* Today at the clinic: live strip instead of a timings banner */}
        <motion.button
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.45 }}
          onClick={() => setActiveTab('clinic-info')}
          className="w-full text-left bg-white rounded-[26px] p-4 shadow-[0_10px_30px_-20px_rgba(59,10,36,0.35)]"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-[17px] font-bold text-plum tracking-[-0.01em]">Today at the clinic</h3>
            <span className="text-[12px] font-semibold text-rose">Clinic info →</span>
          </div>
          <DayStrip />
          <p className="text-[12px] text-plum/55 mt-2.5">385, Bharathiyar Road, Kovil Pathu, Karaikal</p>
        </motion.button>

        {/* Help band */}
        <div className="relative overflow-hidden bg-plum rounded-[26px] p-4 text-white">
          <Kolam n={2} step={14} stroke="rgba(255,255,255,0.4)" dot="rgba(255,255,255,0.6)" className="absolute -right-8 -bottom-10 w-36 h-36 opacity-25" />
          <h3 className="relative font-display text-[17px] font-bold tracking-[-0.01em]">Not sure what you need?</h3>
          <p className="relative text-[12.5px] text-white/65 mt-0.5 max-w-[78%]">Talk to the clinic. Someone will help you decide.</p>
          <div className="relative flex gap-2 mt-3">
            <motion.button whileTap={{ scale: 0.96 }} onClick={onOpenCall} className="flex-1 bg-white text-plum font-bold text-[13px] py-2.5 rounded-2xl">
              Call
            </motion.button>
            <motion.button whileTap={{ scale: 0.96 }} onClick={onOpenWhatsApp} className="flex-1 bg-leaf text-white font-bold text-[13px] py-2.5 rounded-2xl">
              WhatsApp
            </motion.button>
          </div>
        </div>

        <BuiltByBadge onOpenCredits={() => setActiveTab('credits')} />
      </div>
    </section>
  );
};
