"use client";

import { useState } from "react";
import { CaretUp } from "@/components/icons";
import { motion, useReducedMotion, useScroll, useMotionValueEvent } from "motion/react";

export function ScrollTop() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 600);
  });

  return (
    <motion.button
      type="button"
      aria-label="Kembali ke atas"
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })}
      initial={false}
      animate={
        visible
          ? { opacity: 1, y: 0, pointerEvents: "auto" as const }
          : { opacity: 0, y: 12, pointerEvents: "none" as const }
      }
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="fixed bottom-8 right-6 z-[60] flex h-11 w-11 items-center justify-center rounded-full bg-primary-900 text-white shadow-[0_12px_40px_rgba(1,51,153,0.2)] transition-colors hover:bg-primary-600"
    >
      <CaretUp size={22} weight="bold" />
    </motion.button>
  );
}