import React, { useState } from 'react';
import {
  User,
  Phone,
  MapPin,
  Globe,
  FileText,
  ShieldCheck,
  ChevronRight,
  Heart,
  LogOut,
  Bell,
  ExternalLink,
  Code2,
} from 'lucide-react';
import { HeaderNav } from './HeaderNav';
import { BuiltByBadge } from './ui/BuiltByBadge';
import { TabType } from '../types';

interface ProfileScreenProps {
  /** Name and phone from the patient's latest booking on this phone, if any. */
  patient: { name: string; phone: string } | null;
  setActiveTab: (tab: TabType) => void;
  onOpenCall: () => void;
  onOpenWhatsApp: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  patient,
  setActiveTab,
  onOpenCall,
  onOpenWhatsApp,
}) => {
  const [language, setLanguage] = useState<'English' | 'Tamil'>('English');
  const initials = patient
    ? patient.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
    : '';

  return (
    <div className="flex-1 overflow-y-auto pb-20 bg-slate-50/50">
      <HeaderNav
        title="Patient Profile"
        subtitle="Personal info & health preferences"
        onBack={() => setActiveTab('home')}
      />

      <div className="px-5 pt-4 space-y-5">
        {/* Profile Card: the patient's details from their latest booking on this phone */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 border-2 border-pink-200 font-bold text-xl shrink-0">
            {initials || <User className="w-7 h-7" />}
          </div>

          {patient ? (
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-extrabold text-gray-900 leading-tight truncate">{patient.name}</h2>
              <p className="text-xs text-gray-500 font-semibold">{patient.phone}</p>
              <p className="text-[10px] text-gray-400 font-semibold mt-1">From your last booking on this phone</p>
            </div>
          ) : (
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-extrabold text-gray-900 leading-tight">Your details</h2>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Book an appointment and we’ll remember your name and number on this phone.
              </p>
              <button
                onClick={() => setActiveTab('book-appointment')}
                className="mt-2 text-xs font-extrabold text-pink-600 hover:underline"
              >
                Book an appointment →
              </button>
            </div>
          )}
        </div>

        {/* Menu Settings List */}
        <div className="bg-white rounded-3xl p-2 border border-gray-100 shadow-2xs divide-y divide-gray-100">
          <button
            onClick={() => setActiveTab('health-records')}
            className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors rounded-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-800">My Health Record Notes</span>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>

          <button
            onClick={() => setActiveTab('clinic-info')}
            className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors rounded-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-800">Thaai Clinic Location & Map</span>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>

          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-gray-800 block">App Language</span>
                <span className="text-[10px] text-gray-400 font-semibold">
                  English / தமிழ் (Tamil)
                </span>
              </div>
            </div>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="text-xs font-bold bg-slate-100 text-pink-600 px-3 py-1.5 rounded-xl border-none focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Tamil">தமிழ்</option>
            </select>
          </div>

          <button
            onClick={onOpenCall}
            className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors rounded-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-800">Emergency Helpline</span>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>

          <button
            onClick={() => setActiveTab('credits')}
            className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors rounded-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gray-900 text-white flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="text-xs font-bold text-gray-800 block">About this website</span>
                <span className="text-[10px] text-gray-400 font-semibold">Credits · built by builtbygsv.in</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* Clinic Address & Map Banner */}
        <div className="bg-pink-50/80 rounded-3xl p-5 border border-pink-100 space-y-2">
          <div className="flex items-center gap-2 text-pink-600 font-extrabold text-xs uppercase tracking-wider">
            <MapPin className="w-4 h-4" /> Thaai Clinic
          </div>
          <p className="text-xs text-gray-800 font-semibold leading-relaxed">
            385, Bharathiyar Road, Kovil Pathu, Karaikal, Puducherry 609602
          </p>
          <a
            href="https://maps.google.com/?q=Thaai+Clinic+Karaikal"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-pink-600 hover:underline pt-1"
          >
            Get Directions in Google Maps <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <BuiltByBadge onOpenCredits={() => setActiveTab('credits')} />
      </div>
    </div>
  );
};
