import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/** Shared easing for Overview motion: quick start, long soft settle. */
export const OVERVIEW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealProps {
  children: ReactNode;
  /** Seconds to wait once the block scrolls into view. Keep small so lower sections never feel late. */
  delay?: number;
  className?: string;
}

/** Fade-up that plays when the block scrolls into view (once). Plain div under reduced motion. */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.6, delay, ease: OVERVIEW_EASE }}
    >
      {children}
    </motion.div>
  );
}
