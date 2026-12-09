import React, { useState } from 'react';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { Search, X } from 'lucide-react';
import { HeaderNav } from './HeaderNav';
import { HealthTip, TabType } from '../types';
import { EASE_OUT } from './ui/Motion';
import { Kolam, KolamMark } from './ui/Kolam';

interface HealthTipsScreenProps {
  tips: HealthTip[];
  setActiveTab: (tab: TabType) => void;
  onToggleLike: (id: string) => void;
}

/** Category colour lives in a dot + text tint — no icon per category. */
const CATEGORY_STYLE: Record<HealthTip['category'], { dot: string; text: string; soft: string }> = {
  Wellness: { dot: 'bg-leaf', text: 'text-leaf', soft: 'bg-leaf/10' },
  Nutrition: { dot: 'bg-turmeric', text: 'text-[#9A6A08]', soft: 'bg-turmeric/15' },
  'Chronic Care': { dot: 'bg-plum', text: 'text-plum', soft: 'bg-plum/[0.07]' },
  'Child Health': { dot: 'bg-rose', text: 'text-rose', soft: 'bg-rose/10' },
};

const CategoryTag: React.FC<{ category: HealthTip['category']; extra?: string }> = ({ category, extra }) => {
  const st = CATEGORY_STYLE[category];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${st.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
      {category}
      {extra && <span className="text-plum/40 font-medium">· {extra}</span>}
    </span>
  );
};

/** Hand-drawn heart that fills when marked helpful. */
const LikeButton: React.FC<{ tip: HealthTip; onToggle: () => void; solid?: boolean }> = ({ tip, onToggle, solid }) => (
  <motion.button
    whileTap={{ scale: 0.88 }}
    onClick={onToggle}
    aria-pressed={!!tip.isLiked}
    aria-label={tip.isLiked ? 'Marked helpful' : 'Mark as helpful'}
    className={`inline-flex items-center gap-1.5 text-[12px] font-semibold rounded-full transition-colors ${
      solid ? `px-4 py-2 ${tip.isLiked ? 'bg-rose text-white' : 'bg-blush text-plum'}` : tip.isLiked ? 'text-rose' : 'text-plum/45'
    }`}
  >
    <motion.svg
      key={tip.isLiked ? 'on' : 'off'}
      viewBox="0 0 24 24"
      className="w-4 h-4"
      initial={{ scale: 0.5 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 600, damping: 12 }}
      aria-hidden="true"
    >
      <path
        d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"
        fill={tip.isLiked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </motion.svg>
    <span className="tabular-nums">{tip.likes}</span> found this helpful
  </motion.button>
);

export const HealthTipsScreen: React.FC<HealthTipsScreenProps> = ({
  tips,
  setActiveTab,
  onToggleLike,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const sheetDrag = useDragControls();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['All', 'Wellness', 'Nutrition', 'Chronic Care', 'Child Health'];
  const selectedTip = tips.find((t) => t.id === selectedId) ?? null;

  const featured = tips.length ? [...tips].sort((x, y) => y.likes - x.likes)[0] : null;

  const filteredTips = tips.filter((t) => {
    const matchesCat = activeCategory === 'All' || t.category === activeCategory;
    const q = searchQuery.toLowerCase();
    return matchesCat && (t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q));
  });

  return (
    <div className="flex-1 overflow-y-auto pb-28 bg-blush">
      <HeaderNav
        title="Health tips"
        subtitle="Short, practical advice from Dr. Sakthimaindan"
        onBack={() => setActiveTab('home')}
      />

      <div className="px-4 pt-4 space-y-4">
        {/* Featured tip: the most-liked one, as an editorial plate */}
        {featured && (
          <motion.button
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            onClick={() => setSelectedId(featured.id)}
            className="w-full text-left relative overflow-hidden rounded-[28px] bg-plum text-white p-5 pb-4"
          >
            <Kolam
              n={3}
              step={16}
              stroke="rgba(255,255,255,0.45)"
              dot="rgba(255,255,255,0.7)"
              className="absolute -right-16 -top-16 w-52 h-52 opacity-20"
              draw
              delay={0.2}
            />
            <span className="relative text-[12px] font-semibold text-turmeric">Most read this week</span>
            <h2 className="relative font-display text-[23px] font-bold leading-[1.12] tracking-[-0.02em] mt-1.5 max-w-[88%]">
              {featured.title}
            </h2>
            <p className="relative text-[13px] text-white/65 leading-relaxed mt-2 line-clamp-2">{featured.summary}</p>
            <span className="relative flex items-center justify-between mt-4 pt-3 border-t border-white/10 text-[12px]">
              <span className="text-white/55">
                {featured.category} · {featured.readTime}
              </span>
              <span className="font-bold text-white">Read →</span>
            </span>
          </motion.button>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-plum/35 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search fever, sugar, children…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search health tips"
            className="w-full pl-10 pr-10 py-3 bg-white rounded-2xl text-[13px] text-plum placeholder:text-plum/35 focus:outline-none focus:ring-2 focus:ring-rose/40"
          />
          <AnimatePresence>
            {searchQuery && (
              <motion.button
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-blush text-plum/60 flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Category filter: underline slides between words */}
        <div className="flex gap-4 overflow-x-auto hide-scrollbar -mx-4 px-5 border-b border-plum/10" role="tablist">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            const count = cat === 'All' ? tips.length : tips.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={`relative pb-2.5 pt-1 text-[13px] whitespace-nowrap transition-colors ${
                  active ? 'text-plum font-bold' : 'text-plum/45 font-semibold'
                }`}
              >
                {cat}
                <sup className="ml-0.5 text-[10px] text-plum/35 font-semibold">{count}</sup>
                {active && (
                  <motion.span
                    layoutId="tips-category-line"
                    className="absolute left-0 right-0 -bottom-px h-[3px] rounded-full bg-rose"
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tips: numbered editorial rows */}
        <motion.ol layout className="divide-y divide-plum/[0.07] bg-white rounded-[26px] px-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {filteredTips.map((tip, i) => (
              <motion.li
                key={tip.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT, delay: i * 0.04 } }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                className="py-4 flex gap-3.5"
              >
                <span className="font-display text-[26px] font-bold leading-none text-rose/25 tabular-nums w-8 shrink-0 pt-0.5">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <CategoryTag category={tip.category} extra={tip.readTime} />
                  <button
                    onClick={() => setSelectedId(tip.id)}
                    className="block text-left font-display text-[16.5px] font-bold text-plum leading-snug tracking-[-0.01em] mt-1"
                  >
                    {tip.title}
                  </button>
                  <p className="text-[13px] text-plum/60 leading-relaxed line-clamp-2 mt-1">{tip.summary}</p>
                  <div className="flex items-center justify-between mt-2.5">
                    <LikeButton tip={tip} onToggle={() => onToggleLike(tip.id)} />
                    <button onClick={() => setSelectedId(tip.id)} className="text-[12px] font-bold text-rose">
                      Read →
                    </button>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
          {filteredTips.length === 0 && (
            <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-10 text-[13px] text-plum/55">
              <KolamMark className="w-6 h-6 text-rose/40 mx-auto mb-2" />
              Nothing matches “{searchQuery}”. Try another word.
            </motion.li>
          )}
        </motion.ol>

        <p className="text-center text-[12px] text-plum/45 px-6 pb-2">
          General guidance only. For anything that worries you, talk to the doctor.
        </p>
      </div>

      {/* Article Reading Bottom Sheet */}
      <AnimatePresence>
        {selectedTip && (
          <motion.div
            key="tip-sheet"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedId(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedTip.title}
              onClick={(e) => e.stopPropagation()}
              initial={{ y: '100%' }}
              animate={{ y: 0, transition: { type: 'spring', stiffness: 380, damping: 38 } }}
              exit={{ y: '100%', transition: { duration: 0.22, ease: 'easeIn' } }}
              drag="y"
              dragListener={false}
              dragControls={sheetDrag}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 120 || info.velocity.y > 600) setSelectedId(null);
              }}
              className="bg-white rounded-t-[28px] sm:rounded-3xl max-w-[430px] w-full max-h-[85vh] overflow-y-auto shadow-2xl"
            >
              <div
                onPointerDown={(e) => sheetDrag.start(e)}
                className="sticky top-0 bg-white pt-3 pb-2 flex justify-center z-10 cursor-grab active:cursor-grabbing touch-none"
              >
                <span className="w-10 h-1.5 rounded-full bg-plum/15" aria-hidden="true" />
              </div>
              <div className="px-6 pb-6">
                <div className="flex justify-between items-start gap-3">
                  <CategoryTag category={selectedTip.category} extra={selectedTip.readTime} />
                  <button
                    onClick={() => setSelectedId(null)}
                    aria-label="Close article"
                    className="w-8 h-8 rounded-full bg-blush text-plum/60 flex items-center justify-center shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h2 className="font-display text-[25px] font-bold text-plum leading-[1.12] tracking-[-0.02em] mt-2">
                  {selectedTip.title}
                </h2>

                <blockquote className="mt-4 pl-4 border-l-[3px] border-rose">
                  <p className="text-[14.5px] text-plum leading-relaxed">{selectedTip.summary}</p>
                  <footer className="text-[12px] text-plum/50 mt-1.5">Dr. Sakthimaindan</footer>
                </blockquote>

                <motion.ol
                  initial="hidden"
                  animate="show"
                  variants={{ hidden: {}, show: { transition: { delayChildren: 0.15, staggerChildren: 0.07 } } }}
                  className="mt-5 space-y-4"
                >
                  {selectedTip.content.map((p, idx) => (
                    <motion.li
                      key={idx}
                      variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                      className="flex items-start gap-3"
                    >
                      <span className="font-display text-[20px] font-bold text-rose leading-none w-6 shrink-0 tabular-nums pt-0.5">
                        {idx + 1}
                      </span>
                      <p className="flex-1 text-[14px] text-plum/75 leading-relaxed">{p}</p>
                    </motion.li>
                  ))}
                </motion.ol>

                <div className="mt-6 pt-4 border-t border-plum/10 flex items-center justify-between gap-3">
                  <LikeButton tip={selectedTip} onToggle={() => onToggleLike(selectedTip.id)} solid />
                  <button onClick={() => setSelectedId(null)} className="text-[13px] font-bold text-plum/60 px-3 py-2">
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
