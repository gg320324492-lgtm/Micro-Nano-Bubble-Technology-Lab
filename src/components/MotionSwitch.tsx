// src/components/MotionSwitch.tsx
// 右下角「动效方案 / 页眉模式」切换器
// 不影响版式：固定定位浮层，可折叠，状态写入 localStorage 并同步到 html[data-*]
"use client";

import { useState, useSyncExternalStore } from "react";
import {
  HEADER_LABELS,
  HEADER_MODES,
  MOTION_EVENT,
  MOTION_LABELS,
  MOTION_LEVELS,
  applyHeader,
  applyMotion,
  type HeaderMode,
  type MotionLevel,
} from "@/lib/motion";

/** 订阅动效方案变更事件（切换器写入 html[data-motion] 后派发） */
function subscribe(onChange: () => void) {
  window.addEventListener(MOTION_EVENT, onChange);
  return () => window.removeEventListener(MOTION_EVENT, onChange);
}

function getMotionSnapshot(): MotionLevel {
  const v = document.documentElement.dataset.motion;
  return v === "off" || v === "full" ? v : "base";
}

function getHeaderSnapshot(): HeaderMode {
  const v = document.documentElement.dataset.header;
  return v === "solid" ? "solid" : "transparent";
}

// SSR 阶段没有 localStorage，用默认值；hydration 后自动切到真实值
const getMotionServer = (): MotionLevel => "base";
const getHeaderServer = (): HeaderMode => "transparent";

export default function MotionSwitch() {
  const motion = useSyncExternalStore(
    subscribe,
    getMotionSnapshot,
    getMotionServer,
  );
  const header = useSyncExternalStore(
    subscribe,
    getHeaderSnapshot,
    getHeaderServer,
  );

  // 折叠状态用 URL hash 之外的本地 state 即可（不涉及外部系统）
  const [open, setOpen] = useState(false);

  return (
    <div className={`motion-switch${open ? " is-open" : ""}`}>
      <button
        type="button"
        className="motion-switch__toggle"
        aria-expanded={open}
        aria-label={open ? "收起动效设置" : "展开动效设置"}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="motion-switch__dot" aria-hidden="true" />
        <span>动效</span>
        <span className="motion-switch__cur">{MOTION_LABELS[motion].zh}</span>
      </button>

      {open ? (
        <div className="motion-switch__panel" role="group" aria-label="动效与页眉设置">
          <div className="motion-switch__row">
            <div className="motion-switch__label">动效方案</div>
            <div className="motion-switch__seg">
              {MOTION_LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  className={motion === lv ? "is-on" : ""}
                  aria-pressed={motion === lv}
                  onClick={() => applyMotion(lv)}
                >
                  {MOTION_LABELS[lv].zh}
                </button>
              ))}
            </div>
            <p className="motion-switch__desc">{MOTION_LABELS[motion].desc}</p>
          </div>

          <div className="motion-switch__row">
            <div className="motion-switch__label">页眉模式</div>
            <div className="motion-switch__seg">
              {HEADER_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={header === m ? "is-on" : ""}
                  aria-pressed={header === m}
                  onClick={() => applyHeader(m)}
                >
                  {HEADER_LABELS[m].zh}
                </button>
              ))}
            </div>
            <p className="motion-switch__desc">{HEADER_LABELS[header].desc}</p>
          </div>

          <p className="motion-switch__hint">选择会记住，下次打开仍然生效。</p>
        </div>
      ) : null}
    </div>
  );
}
