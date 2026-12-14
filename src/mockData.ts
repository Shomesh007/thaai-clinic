import { Appointment, HealthRecord, HealthTip, NotificationItem } from './types';

// Patients start with no appointments or records: these lists only ever hold
// what the patient booked or noted on this phone.
export const INITIAL_APPOINTMENTS: Appointment[] = [];

export const INITIAL_HEALTH_RECORDS: HealthRecord[] = [];

/**
 * IDs of the demo entries earlier versions seeded into every visitor's
 * localStorage. App.tsx strips them from saved data.
 */
export const DEMO_IDS = new Set([
  'THAAI-2024-8821',
  'THAAI-2024-7102',
  'REC-901',
  'REC-884',
  'REC-750',
  'NOTIF-1',
]);

export const INITIAL_HEALTH_TIPS: HealthTip[] = [
  {
    id: 'TIP-1',
    title: '5 Daily Habits to Keep Seasonal Flu & Cough Away',
    category: 'Wellness',
    readTime: '3 min read',
    summary: 'Simple preventive practices including warm water hydration, proper hand hygiene, and immune-boosting remedies.',
    content: [
      'Drink at least 8-10 glasses of warm water daily to flush out toxins and keep airways moist.',
      'Incorporate traditional immune boosters like ginger-turmeric tea and amla (gooseberry) in daily diet.',
      'Wash hands thoroughly before meals and after coming home from crowded places.',
      'Get 7-8 hours of sound sleep every night to allow your immune system to repair and rejuvenate.',
    ],
    likes: 124,
    isLiked: false,
  },
  {
    id: 'TIP-2',
    title: 'Understanding Diabetes: Morning Walk & Glycemic Control',
    category: 'Chronic Care',
    readTime: '4 min read',
    summary: 'How a 30-minute brisk morning walk improves insulin sensitivity and prevents sudden glucose spikes.',
    content: [
      'Physical activity increases glucose uptake by skeletal muscle cells without requiring extra insulin.',
      'Aim for a regular brisk walk during cooler morning hours.',
      'Pair physical exercise with fiber-rich foods like whole grains, legumes, and fresh leafy greens.',
      'Monitor blood glucose levels regularly as advised by Dr. Sakthimaindan Karthigeyan.',
    ],
    likes: 210,
    isLiked: false,
  },
  {
    id: 'TIP-3',
    title: 'Child Vaccination Schedule & Post-Vaccine Care',
    category: 'Child Health',
    readTime: '5 min read',
    summary: 'Essential vaccination milestones for infants and young children, plus comforting care guidelines.',
    content: [
      'Timely immunization protects children against severe preventable infectious diseases.',
      'Mild fever after vaccination is normal—apply a cool damp cloth and give prescribed pediatric paracetamol if recommended.',
      'Keep your vaccination record card safe and bring it to every clinic visit.',
    ],
    likes: 89,
    isLiked: false,
  },
  {
    id: 'TIP-4',
    title: 'Hydration & Nutrition in Coastal & Warm Weather',
    category: 'Nutrition',
    readTime: '2 min read',
    summary: 'Preventing heat exhaustion and dehydration with tender coconut water, buttermilk, and electrolyte balance.',
    content: [
      'Replenish lost electrolytes with natural drinks like fresh coconut water, spiced buttermilk (Neer Mor), and fresh lime water.',
      'Avoid excessive caffeine and carbonated sugary drinks which can worsen dehydration.',
    ],
    likes: 315,
    isLiked: false,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'NOTIF-2',
    title: 'Clinic hours',
    message: 'Thaai Clinic is open every day, 8:00 AM to 1:00 PM and 5:00 PM to 11:00 PM.',
    time: 'Clinic notice',
    read: true,
    type: 'clinic',
  },
  {
    id: 'NOTIF-3',
    title: 'Health tips from the doctor',
    message: 'Read Dr. Sakthimaindan’s tips on flu prevention, diabetes, child vaccination and staying hydrated.',
    time: 'Health tips',
    read: true,
    type: 'tip',
  },
];
