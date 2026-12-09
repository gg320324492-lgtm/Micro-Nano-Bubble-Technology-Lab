// src/lib/motion.ts
// 动效方案与页眉模式的客户端状态（localStorage + html[data-*] 属性）
// 供 MotionSwitch 切换器与防闪白脚本共用

export type MotionLevel = "off" | "base" | "full";
export type HeaderMode = "transparent" | "solid";

export const MOTION_KEY = "mnb-motion";
export const HEADER_KEY = "mnb-header";

/** 动效方案变更事件名（Reveal 等组件监听它以即时生效） */
export const MOTION_EVENT = "mnb:motion-change";

export const MOTION_LEVELS: MotionLevel[] = ["off", "base", "full"];
export const HEADER_MODES: HeaderMode[] = ["transparent", "solid"];

export const MOTION_DEFAULT: MotionLevel = "base";
export const HEADER_DEFAULT: HeaderMode = "transparent";

export const MOTION_LABELS: Record<MotionLevel, { zh: string; desc: string }> = {
  off: { zh: "关闭", desc: "无入场 / 无过渡，适合需要专注阅读或低性能设备" },
  base: { zh: "基础", desc: "区块入场 + 基础悬停 + 页眉过渡（默认）" },
  full: { zh: "完整", desc: "额外开启视差、磁吸按钮、光标高光与路由转场" },
};

export const HEADER_LABELS: Record<HeaderMode, { zh: string; desc: string }> = {
  transparent: { zh: "透明", desc: "首屏透明，滚动后变毛玻璃（首页轮播图可完整透出）" },
  solid: { zh: "实底", desc: "始终实底深蓝，导航可读性最高" },
};

function isMotion(v: string | null): v is MotionLevel {
  return v === "off" || v === "base" || v === "full";
}

function isHeader(v: string | null): v is HeaderMode {
  return v === "transparent" || v === "solid";
}

export function readMotion(): MotionLevel {
  if (typeof window === "undefined") return MOTION_DEFAULT;
  try {
    const v = window.localStorage.getItem(MOTION_KEY);
    if (isMotion(v)) return v;
    // 用户从未选择过：尊重系统「减少动效」偏好，默认关闭。
    // 一旦用户在切换器里显式选了基础/完整，就以用户选择为准（见 useSkipReveal）。
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "off"
      : MOTION_DEFAULT;
  } catch {
    return MOTION_DEFAULT;
  }
}

export function readHeader(): HeaderMode {
  if (typeof window === "undefined") return HEADER_DEFAULT;
  try {
    const v = window.localStorage.getItem(HEADER_KEY);
    return isHeader(v) ? v : HEADER_DEFAULT;
  } catch {
    return HEADER_DEFAULT;
  }
}

export function applyMotion(level: MotionLevel) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.motion = level;
  try {
    window.localStorage.setItem(MOTION_KEY, level);
  } catch {
    /* 隐私模式下 localStorage 可能不可写，忽略 */
  }
  // 通知已挂载的动效组件（如 Reveal）立即响应切换
  window.dispatchEvent(new CustomEvent(MOTION_EVENT, { detail: level }));
}

export function applyHeader(mode: HeaderMode) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.header = mode;
  try {
    window.localStorage.setItem(HEADER_KEY, mode);
  } catch {
    /* 同上 */
  }
  // 同一事件通道：MotionSwitch 的页眉按钮高亮依赖它即时更新
  window.dispatchEvent(new CustomEvent(MOTION_EVENT, { detail: { header: mode } }));
}

/** 当前动效等级是否允许入场动画（off 时 Reveal 直接渲染终态） */
export function motionAllowsReveal(): boolean {
  if (typeof document === "undefined") return true;
  return document.documentElement.dataset.motion !== "off";
}

/** 是否启用「完整」档的增强效果（视差 / 磁吸 / 光标高光 / 路由转场） */
export function motionIsFull(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.motion === "full";
}
