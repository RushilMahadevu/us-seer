"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface AppLoadingScreenProps {
  isLoading: boolean;
  isResetting?: boolean;
}

export default function AppLoadingScreen({ isLoading, isResetting = false }: AppLoadingScreenProps) {
  const active = isLoading || isResetting;
  const [visible, setVisible] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    // Cached data usually arrives immediately. Avoid flashing a loading screen.
    if (!active) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 180);
    return () => window.clearTimeout(timer);
  }, [active]);

  return (
    <AnimatePresence>
      {active && visible && (
        <motion.div
          key="map-loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.15 }}
          className="absolute inset-0 z-40 flex items-center justify-center bg-background"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-4 w-4 rounded-full border border-primary/20 border-t-primary motion-safe:animate-spin" aria-hidden="true" />
            <span>{isResetting ? "Resetting the map…" : "Opening the map…"}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
