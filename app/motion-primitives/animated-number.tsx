"use client";
import {
  motion,
  useSpring,
  useTransform,
  useReducedMotion,
} from "motion/react";
import { useEffect } from "react";
export function AnimatedNumber({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 420, damping: 42 });
  const display = useTransform(spring, (current) =>
    Math.round(current).toLocaleString("en-US"),
  );
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) spring.jump(value);
    else spring.set(value);
  }, [value, spring, reduced]);
  return (
    <motion.span style={{ fontVariantNumeric: "tabular-nums" }}>
      {display}
    </motion.span>
  );
}
