import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy } from 'lucide-react';
import { Achievement, ACHIEVEMENTS } from '../engine/achievements';

interface Props {
  achievementsQueue: string[];
  onPopupDone: (id: string) => void;
}

export function AchievementPopup({ achievementsQueue, onPopupDone }: Props) {
  const [current, setCurrent] = useState<Achievement | null>(null);

  useEffect(() => {
    if (!current && achievementsQueue.length > 0) {
      const id = achievementsQueue[0];
      const ach = ACHIEVEMENTS.find(a => a.id === id);
      if (ach) {
        setCurrent(ach);
        setTimeout(() => {
          setCurrent(null);
          onPopupDone(id);
        }, 4000);
      } else {
        onPopupDone(id);
      }
    }
  }, [achievementsQueue, current, onPopupDone]);

  return (
    <div className="fixed top-8 right-8 z-[9999] pointer-events-none">
      <AnimatePresence>
        {current && (
          <motion.div
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9 }}
            className="bg-white/95 backdrop-blur-md border-[3px] border-amber-300 shadow-2xl rounded-2xl p-4 flex gap-4 w-80 items-center"
          >
            <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse">
               <Trophy className="text-amber-500" size={32} />
            </div>
            <div>
               <p className="text-xs font-bold text-amber-500 uppercase tracking-widest mb-1">成就解锁!</p>
               <h4 className="text-lg font-black text-slate-800 leading-tight">{current.name}</h4>
               <p className="text-sm text-slate-500 leading-tight mt-1">{current.description}</p>
               <p className="text-sm font-bold text-emerald-500 mt-1">+{current.rewardCoins} 金币</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
