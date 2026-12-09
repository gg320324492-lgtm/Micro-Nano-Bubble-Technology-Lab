// src/components/motion/MotionEngine.tsx
// 全站动效引擎（round 10 选定 A · 滑入交错）
// Reveal 章节级入场（左/右/下方向滑入 + 弹性收尾）；RevealItem 卡片级自下交错
// slide variants：dirX 非零时水平滑入 72px，否则自下浮起 44px；弹性 ease [0.22, 1, 0.36, 1]
// 动效方案（html[data-motion]）：off 时直接渲染终态，不做入场。
// 系统 prefers-reduced-motion 只决定**默认档位**（首次访问默认 off），
// 用户在切换器里显式选择后以用户为准。
"use client";

import { motion, type Variants } from "framer-motion";
import { useSyncExternalStore, type ReactNode } from "react";
import { MOTION_EVENT, type MotionLevel } from "@/lib/motion";

export type RevealSide = "left" | "right" | "bottom" | "none";

export function buildVariants(
  _style: "slide",
  side: RevealSide,
  delay: number,
): Variants {
  const dirX = side === "left" ? -1 : side === "right" ? 1 : 0;
  return {
    hidden: { opacity: 0, x: dirX ? dirX * 72 : 0, y: dirX ? 0 : 44 },
    show: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1], delay },
    },
  };
}

/* ── 订阅 html[data-motion]（切换器派发 MOTION_EVENT 时更新） ── */

function subscribe(onChange: () => void) {
  window.addEventListener(MOTION_EVENT, onChange);
  return () => window.removeEventListener(MOTION_EVENT, onChange);
}

function getLevelSnapshot(): MotionLevel {
  const v = document.documentElement.dataset.motion;
  return v === "off" || v === "full" ? v : "base";
}

const getLevelServer = (): MotionLevel => "base";

/** 当前动效方案；切换器变更时即时更新 */
export function useMotionLevel(): MotionLevel {
  return useSyncExternalStore(subscribe, getLevelSnapshot, getLevelServer);
}

/**
 * 是否跳过入场动画（直接渲染终态）。
 * 只看切换器档位：只有「关闭」才跳过。
 * 系统 prefers-reduced-motion 影响的是**默认档位**（首次访问默认关闭，
 * 见 lib/motion.ts 的 readMotion），但用户在切换器里显式选了基础/完整
 * 就以用户选择为准 —— 否则在 reduce-motion 环境下三档都没有入场动画，
 * 切换器形同虚设。
 */
function useSkipReveal(): boolean {
  return useMotionLevel() === "off";
}

export function Reveal({
  children,
  side = "bottom",
  delay = 0,
  className,
  margin = "-80px",
}: {
  children: ReactNode;
  side?: RevealSide;
  delay?: number;
  className?: string;
  margin?: string;
}) {
  const skip = useSkipReveal();
  const variants = buildVariants("slide", side, delay);

  // 跳过入场：直接渲染终态，避免内容因停在 hidden 而不可见
  if (skip) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ── 卡片级入场：区块内部子元素交错（自下浮起） ── */

export function RevealItem({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const skip = useSkipReveal();
  const variants = buildVariants("slide", "bottom", delay);

  if (skip) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
