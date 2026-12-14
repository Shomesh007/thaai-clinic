import React from 'react';
import { Bell } from 'lucide-react';
import { motion } from 'motion/react';
import { Appointment, TabType } from '../types';
import homeBg from '../assets/home-bg.png';
import drSakthiImage from '../assets/dr_sakthi_image.jpeg';
import bookApptIcon from '../assets/book_appointment.png';
import myApptsIcon from '../assets/my_appointments.png';
import consultNowIcon from '../assets/consult_now.png';
import healthRecordsIcon from '../assets/health_records.png';
import healthTipsIcon from '../assets/health_tips.png';
import clinicInfoIcon from '../assets/clinic_info.png';
import { BuiltByBadge } from './ui/BuiltByBadge';
import { EASE_OUT, fadeUp, stagger } from './ui/Motion';
import { Kolam } from './ui/Kolam';
import { DayStrip, OpenStatusPill } from './ui/OpenStatus';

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

        {/* BEGIN: Quick Access Section */}
        <div>
          <h2 className="text-xs sm:text-sm font-bold text-indigo-950 mb-2.5 px-1">Quick Access</h2>
          <motion.div variants={stagger(0.15, 0.06)} initial="hidden" animate="show" className="grid grid-cols-3 gap-2.5">
            {/* 1. Book Appointment */}
            <motion.button
              variants={fadeUp}
              whileTap={{ scale: 0.94 }}
              onClick={() => setActiveTab('book-appointment')}
              className="bg-white border border-gray-100/80 rounded-2xl p-3 flex flex-col items-center text-center shadow-2xs hover:shadow-md hover:border-pink-200 transition-[box-shadow,border-color] group"
            >
              <img
                src={bookApptIcon}
                alt="Book appointment with Dr. Sakthimaindan at Thaai Clinic Karaikal"
                className="w-12 h-12 object-contain mb-1.5 transition-transform group-hover:scale-105"
              />
              <span className="text-[11px] font-bold text-gray-800 group-hover:text-pink-600 leading-snug">
                Book<br />Appointment
              </span>
            </motion.button>

            {/* 2. My Appointments */}
            <motion.button
              variants={fadeUp}
              whileTap={{ scale: 0.94 }}
              onClick={() => setActiveTab('appointments')}
              className="bg-white border border-gray-100/80 rounded-2xl p-3 flex flex-col items-center text-center shadow-2xs hover:shadow-md hover:border-blue-200 transition-[box-shadow,border-color] group"
            >
              <img
                src={myApptsIcon}
                alt="View my appointments at Thaai Clinic"
                className="w-12 h-12 object-contain mb-1.5 transition-transform group-hover:scale-105"
              />
              <span className="text-[11px] font-bold text-gray-800 group-hover:text-blue-600 leading-snug">
                My<br />Appointments
              </span>
            </motion.button>

            {/* 3. Consult Now */}
            <motion.button
              variants={fadeUp}
              whileTap={{ scale: 0.94 }}
              onClick={() => setActiveTab('consult-now')}
              className="bg-white border border-gray-100/80 rounded-2xl p-3 flex flex-col items-center text-center shadow-2xs hover:shadow-md hover:border-emerald-200 transition-[box-shadow,border-color] group"
            >
              <img
                src={consultNowIcon}
                alt="Consult now with general physician in Karaikal"
                className="w-12 h-12 object-contain mb-1.5 transition-transform group-hover:scale-105"
              />
              <span className="text-[11px] font-bold text-gray-800 group-hover:text-emerald-600 leading-snug">
                Consult<br />Now
              </span>
            </motion.button>

            {/* 4. Health Records */}
            <motion.button
              variants={fadeUp}
              whileTap={{ scale: 0.94 }}
              onClick={() => setActiveTab('health-records')}
              className="bg-white border border-gray-100/80 rounded-2xl p-3 flex flex-col items-center text-center shadow-2xs hover:shadow-md hover:border-indigo-200 transition-[box-shadow,border-color] group"
            >
              <img
                src={healthRecordsIcon}
                alt="Access health records at Thaai Clinic Karaikal"
                className="w-12 h-12 object-contain mb-1.5 transition-transform group-hover:scale-105"
              />
              <span className="text-[11px] font-bold text-gray-800 group-hover:text-indigo-600 leading-snug">
                Health<br />Records
              </span>
            </motion.button>

            {/* 5. Health Tips */}
            <motion.button
              variants={fadeUp}
              whileTap={{ scale: 0.94 }}
              onClick={() => setActiveTab('health-tips')}
              className="bg-white border border-gray-100/80 rounded-2xl p-3 flex flex-col items-center text-center shadow-2xs hover:shadow-md hover:border-amber-200 transition-[box-shadow,border-color] group"
            >
              <img
                src={healthTipsIcon}
                alt="Health tips and wellness advice from Dr. Sakthimaindan"
                className="w-12 h-12 object-contain mb-1.5 transition-transform group-hover:scale-105"
              />
              <span className="text-[11px] font-bold text-gray-800 group-hover:text-amber-600 leading-snug">
                Health<br />Tips
              </span>
            </motion.button>

            {/* 6. Clinic Info */}
            <motion.button
              variants={fadeUp}
              whileTap={{ scale: 0.94 }}
              onClick={() => setActiveTab('clinic-info')}
              className="bg-white border border-gray-100/80 rounded-2xl p-3 flex flex-col items-center text-center shadow-2xs hover:shadow-md hover:border-purple-200 transition-[box-shadow,border-color] group"
            >
              <img
                src={clinicInfoIcon}
                alt="Thaai Clinic information, address, and timings in Karaikal"
                className="w-12 h-12 object-contain mb-1.5 transition-transform group-hover:scale-105"
              />
              <span className="text-[11px] font-bold text-gray-800 group-hover:text-purple-600 leading-snug">
                Clinic<br />Info
              </span>
            </motion.button>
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
