// src/components/MotionEnhance.tsx
// 「完整」动效档的增强效果（基础档不含这些）
//   - 卡片悬停上浮 + 光标高光（CSS 见 globals.css 的 .motion-lift / [data-spot]）
//   - 按钮磁吸（指针靠近时轻微跟随）
// 只加行为属性与 class，不改任何版式；关闭或系统 reduce-motion 时自动撤除。
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { MOTION_EVENT } from "@/lib/motion";

/** 需要上浮 + 光标高光的卡片（现有类名，不新增结构） */
const LIFT_SELECTOR = ".rs-cell__link";

/** 需要磁吸的按钮 */
const MAGNET_SELECTOR = ".navy-btn";

/**
 * 是否启用「完整」档增强。
 * 用户在切换器里显式选了「完整」就视为有意覆盖 —— 不再被系统
 * prefers-reduced-motion 整体拦截（否则「完整」与「基础」在 reduce-motion
 * 环境下完全无区别，切换器变成假开关）。
 * 系统偏好仍影响默认档位与入场动画（见 MotionEngine 的 useSkipReveal）。
 */
function isFull(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.motion === "full";
}

/* ── 光标高光：把指针位置写入 --mx / --my ── */
function bindSpot(el: HTMLElement) {
  if (el.dataset.spotBound === "1") return;
  el.dataset.spotBound = "1";
  el.addEventListener("pointermove", (e: PointerEvent) => {
    if (!isFull()) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    el.style.setProperty(
      "--mx",
      (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%",
    );
    el.style.setProperty(
      "--my",
      (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%",
    );
  });
}

/* ── 磁吸：按钮朝指针轻微位移 ── */
function bindMagnet(el: HTMLElement) {
  if (el.dataset.magnetBound === "1") return;
  el.dataset.magnetBound = "1";
  const STRENGTH = 0.22;

  el.addEventListener("pointermove", (e: PointerEvent) => {
    if (!isFull()) {
      el.style.transform = "";
      return;
    }
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * STRENGTH;
    const dy = (e.clientY - (r.top + r.height / 2)) * STRENGTH;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  });

  el.addEventListener("pointerleave", () => {
    el.style.transform = "";
  });
}

function applyEnhancements() {
  const on = isFull();

  document.querySelectorAll<HTMLElement>(LIFT_SELECTOR).forEach((el) => {
    el.classList.toggle("motion-lift", on);
    if (on) {
      if (!el.hasAttribute("data-spot")) el.setAttribute("data-spot", "");
      bindSpot(el);
    } else {
      el.removeAttribute("data-spot");
    }
  });

  document.querySelectorAll<HTMLElement>(MAGNET_SELECTOR).forEach((el) => {
    if (on) {
      bindMagnet(el);
    } else {
      el.style.transform = "";
    }
  });
}

export default function MotionEnhance() {
  const pathname = usePathname();

  // 路由切换后 DOM 重建，需要重新绑定
  useEffect(() => {
    applyEnhancements();
  }, [pathname]);

  // 切换器变更时即时生效
  useEffect(() => {
    const onChange = () => applyEnhancements();
    window.addEventListener(MOTION_EVENT, onChange);
    return () => window.removeEventListener(MOTION_EVENT, onChange);
  }, []);

  return null;
}
