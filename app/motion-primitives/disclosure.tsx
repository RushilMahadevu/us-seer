"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useId, useState } from "react";
export function Disclosure({
  trigger,
  children,
  className,
  defaultOpen = false,
}: {
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  const [open, toggle] = useState(defaultOpen);
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => toggle(!open)}
      >
        {trigger}
      </button>
      <div id={id} style={{ overflow: "hidden" }} inert={!open}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial="collapsed"
              animate="expanded"
              exit="collapsed"
              variants={{
                expanded: { height: "auto", opacity: 1 },
                collapsed: { height: 0, opacity: 0 },
              }}
              transition={{ duration: reduced ? 0 : 0.18 }}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
