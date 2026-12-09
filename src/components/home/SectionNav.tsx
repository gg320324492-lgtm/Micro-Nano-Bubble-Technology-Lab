// src/components/home/SectionNav.tsx
// 首页章节锚点导航（仅手机端）
//
// 首页在手机端约 17 屏，线性滚动到页脚成本很高。这个导航放在页眉内，
// 滚过 Hero 后出现，随页眉一起显隐（页眉下滑隐藏、上滑显示），
// 点击直接跳到对应章节，并高亮当前所在章节。
//
// 只在首页渲染（由 SiteHeader 按 pathname 判断），桌面端由 md:hidden 隐藏——
// 桌面端首页是多栏布局，篇幅短得多，页眉导航已足够。
"use client";

import { useEffect, useState } from "react";

const ITEMS = [
  { id: "sec-pi", zh: "导师" },
  { id: "sec-research", zh: "研究" },
  { id: "sec-industry", zh: "产业化" },
  { id: "sec-outputs", zh: "成果" },
  { id: "sec-people", zh: "团队" },
  { id: "sec-media", zh: "媒体" },
  { id: "sec-contact", zh: "联系" },
] as const;

export default function SectionNav() {
  const [show, setShow] = useState(false);
  const [active, setActive] = useState("");
  // 页眉下滑隐藏时导航上移贴顶；页眉出现时导航退回页眉下方。
  // 不能让导航与页眉重叠：页眉是半透明背景，导航会从后面透出来。
  const [hdrHidden, setHdrHidden] = useState(false);

  // 滚过 Hero 后才显示，避免首屏被导航条压住
  useEffect(() => {
    const hero = document.querySelector(".navy-hero");
    if (!hero) return;
    const io = new IntersectionObserver(
      ([entry]) => setShow(!entry.isIntersecting),
      { threshold: 0, rootMargin: "-72px 0px 0px 0px" },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  // 跟随页眉的显隐状态（页眉用 framer-motion 做 translateY，直接读它的位置）。
  // 页眉显隐是 0.28s 的动画，滚动事件触发时它还没动完，所以每次滚动后持续采样 500ms。
  useEffect(() => {
    let raf = 0;
    let until = 0;
    const update = () => {
      const hdr = document.querySelector(".site-header");
      if (hdr) setHdrHidden(hdr.getBoundingClientRect().top < -20);
    };
    const loop = (now: number) => {
      update();
      if (now < until) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };
    const onScroll = () => {
      until = performance.now() + 500;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // 高亮当前章节：在视口 35%~45% 的窄带里取文档顺序最靠前的可见章节
  useEffect(() => {
    const els = ITEMS.map((i) => document.getElementById(i.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (!els.length) return;

    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const id = (e.target as HTMLElement).id;
          if (e.isIntersecting) visible.add(id);
          else visible.delete(id);
        });
        const first = ITEMS.find((i) => visible.has(i.id));
        setActive(first ? first.id : "");
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <nav
      className="sec-nav md:hidden"
      data-show={show ? "true" : "false"}
      data-hdr={hdrHidden ? "hidden" : "shown"}
      aria-label="首页章节导航"
    >
      <ul className="sec-nav__list">
        {ITEMS.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              className="sec-nav__link"
              data-active={active === it.id ? "true" : "false"}
            >
              {it.zh}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
