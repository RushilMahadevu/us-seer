"use client";
import { motion, type Transition } from "motion/react";
import {
  Children,
  cloneElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";

// Controlled version for links and buttons. Keep the child's own handlers and semantics.
type Item = ReactElement<{ "data-id": string; children: ReactNode }>;
export function AnimatedBackground({
  children,
  value,
  transition = { type: "spring", bounce: 0.12, duration: 0.34 },
}: {
  children: Item[];
  value: string;
  transition?: Transition;
}) {
  const uniqueId = useId();
  return Children.map(children, (child) =>
    cloneElement(
      child,
      {},
      <>
        {value === child.props["data-id"] && (
          <motion.span
            aria-hidden
            className="active-background"
            layoutId={`background-${uniqueId}`}
            transition={transition}
          />
        )}
        <span className="active-content">{child.props.children}</span>
      </>,
    ),
  );
}
