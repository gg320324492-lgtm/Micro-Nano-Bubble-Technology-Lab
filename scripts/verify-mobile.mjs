// 移动端错版回归检测（390×844）
//
// 用法：
//   node scripts/verify-mobile.mjs [baseUrl]
//   默认 http://localhost:3000（需先 npm run dev）
//
// 检测项：
//   1. 横向溢出：任何非 fixed 元素的右边界超出视口
//   2. 竖排文字：直接含文本的元素宽度 < 2.2em 且高度 > 3em（被 grid 压成 0 宽的典型症状）
//   3. 顶栏：品牌区 / 联系按钮 / 汉堡按钮是否互相重叠
//   4. 抽屉：打开后是否铺满整屏（height 应 ≈ 视口高）
//   5. 截图：每页存到 verify-output/mobile-<slug>.png
//
// 依赖 playwright（与 scripts/verify-showcase.mjs 相同）：
//   npm i --no-save playwright && npx playwright install chromium

import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:3000";
const OUT_DIR = path.resolve("./verify-output");

const PAGES = [
  "/",
  "/research",
  "/research/bubble-nucleation-equipment",
  "/publications",
  "/people",
  "/news",
  "/honors",
  "/showcase",
  "/industrialization",
  "/industrialization/aquaculture",
  "/contact",
];

const PROBE = () => {
  const vw = document.documentElement.clientWidth;
  const issues = [];
  const seen = new Set();
  const cls = (el) =>
    (el.className && el.className.baseVal !== undefined
      ? el.className.baseVal
      : String(el.className || "")
    ).slice(0, 50);

  // 被裁剪祖先：元素在 overflow 非 visible 的容器里，超出部分不可见 → 不算错版
  const isClipped = (el) => {
    let n = el.parentElement;
    while (n && n !== document.documentElement) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === "hidden" || ox === "auto" || ox === "scroll" || ox === "clip") return true;
      n = n.parentElement;
    }
    return false;
  };

  document.querySelectorAll("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const cs = getComputedStyle(el);
    if (cs.position === "fixed") return;
    // 装饰性元素（光晕/背景块）不参与文字排版
    if (cs.pointerEvents === "none" && !el.textContent.trim()) return;

    if (r.right > vw + 1 && !isClipped(el)) {
      const k = "溢" + el.tagName + cls(el);
      if (!seen.has(k)) {
        seen.add(k);
        issues.push({
          t: "溢出",
          el: el.tagName.toLowerCase() + "." + cls(el),
          right: Math.round(r.right),
          w: Math.round(r.width),
        });
      }
    }

    const hasText = Array.from(el.childNodes).some(
      (n) => n.nodeType === 3 && n.textContent.trim().length > 0,
    );
    if (hasText) {
      const fs = parseFloat(cs.fontSize);
      if (r.width < fs * 2.2 && r.height > fs * 3) {
        const k = "竖" + el.tagName + cls(el);
        if (!seen.has(k)) {
          seen.add(k);
          issues.push({
            t: "竖排",
            el: el.tagName.toLowerCase() + "." + cls(el),
            w: Math.round(r.width),
            h: Math.round(r.height),
            txt: el.textContent.trim().slice(0, 18),
          });
        }
      }
    }
  });
  return { vw, issues };
};

const HEADER_PROBE = () => {
  const hdr = document.querySelector(".site-header--navy > div");
  if (!hdr) return null;
  const kids = [...hdr.children]
    .filter((c) => getComputedStyle(c).display !== "none")
    .map((c) => {
      const b = c.getBoundingClientRect();
      return {
        cls: String(c.className || "").slice(0, 30),
        left: Math.round(b.left),
        right: Math.round(b.right),
        w: Math.round(b.width),
        h: Math.round(b.height),
      };
    });
  // 相邻元素是否重叠
  const overlaps = [];
  for (let i = 0; i < kids.length - 1; i++) {
    if (kids[i].right > kids[i + 1].left + 1) {
      overlaps.push(`${kids[i].cls} ⇄ ${kids[i + 1].cls}`);
    }
  }

  // 品牌标题是否被 ellipsis 截断
  const title = document.querySelector(".brand__title");
  if (title && title.scrollWidth > title.clientWidth + 1) {
    overlaps.push(
      `品牌标题被截断（${title.clientWidth}px < ${title.scrollWidth}px）：${title.textContent.trim()}`,
    );
  }

  // 按钮/链接文字是否被挤成两行（高度 > 1.8 倍字号）
  [...hdr.querySelectorAll("a, button")].forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none") return;
    const txt = el.textContent.trim();
    if (!txt || txt.length > 4) return; // 图标按钮无文字，跳过
    const fs = parseFloat(cs.fontSize);
    const b = el.getBoundingClientRect();
    if (b.height > fs * 1.8 && b.width < fs * 3) {
      overlaps.push(
        `「${txt}」被挤成两行（${Math.round(b.width)}×${Math.round(b.height)}，字号 ${fs}px）`,
      );
    }
  });

  return { kids, overlaps };
};

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();

  let fail = 0;
  const rows = [];

  for (const p of PAGES) {
    const url = BASE + p;
    let res = { page: p, n: 0, issues: [], overlaps: [], err: null };
    try {
      await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
      // 滚到底触发所有 whileInView 入场动画，再回顶
      const H = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= H; y += 300) {
        await page.evaluate((yy) => window.scrollTo(0, yy), y);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(700);
      await page.evaluate(() => window.scrollTo(0, 0));
      // 等顶栏从「滚动隐藏」状态滑回（framer-motion 0.28s）后再检测/截图
      await page.waitForTimeout(700);

      const probe = await page.evaluate(PROBE);
      const header = await page.evaluate(HEADER_PROBE);
      res.n = probe.issues.length;
      res.issues = probe.issues;
      res.overlaps = header ? header.overlaps : [];
      res.status = page.url().includes(p) ? "ok" : "redirect→" + page.url();
    } catch (e) {
      res.err = String(e).slice(0, 120);
    }

    const slug = p === "/" ? "home" : p.replace(/\//g, "-").replace(/^-/, "");
    await page.screenshot({
      path: path.join(OUT_DIR, `mobile-${slug}.png`),
      fullPage: false,
    });

    const bad = res.n > 0 || res.overlaps.length > 0 || res.err;
    if (bad) fail++;
    rows.push({ ...res, bad });
    console.log(
      `${bad ? "❌" : "✅"} ${p.padEnd(34)} 问题 ${res.n}  顶栏重叠 ${res.overlaps.length}${res.err ? "  ERR " + res.err : ""}`,
    );
    for (const i of res.issues.slice(0, 6)) {
      console.log(`      ${i.t}  ${i.el}  ${i.t === "溢出" ? `right=${i.right} w=${i.w}` : `w=${i.w} h=${i.h} "${i.txt}"`}`);
    }
    for (const o of res.overlaps) console.log(`      顶栏重叠  ${o}`);
  }

  // 抽屉检测（首页）
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const drawer = await page.evaluate(async () => {
    const btn = document.querySelector('button[aria-label="打开菜单"]');
    if (!btn) return { err: "找不到汉堡按钮" };
    btn.click();
    await new Promise((r) => setTimeout(r, 600));
    const d = document.querySelector(".drawer");
    if (!d) return { err: "抽屉未渲染" };
    const r = d.getBoundingClientRect();
    const cs = getComputedStyle(d);
    return {
      h: Math.round(r.height),
      w: Math.round(r.width),
      top: Math.round(r.top),
      left: Math.round(r.left),
      parent: d.parentElement.tagName.toLowerCase(),
      bg: cs.backgroundColor,
      vh: window.innerHeight,
    };
  });
  const drawerOk =
    !drawer.err && Math.abs(drawer.h - drawer.vh) <= 2 && drawer.parent === "body";
  if (!drawerOk) fail++;
  console.log(
    `${drawerOk ? "✅" : "❌"} 抽屉：${drawer.err ? drawer.err : `高 ${drawer.h}/${drawer.vh}，宽 ${drawer.w}，父节点 <${drawer.parent}>，背景 ${drawer.bg}`}`,
  );
  await page.screenshot({ path: path.join(OUT_DIR, "mobile-drawer.png") });

  await browser.close();
  console.log(`\n${fail === 0 ? "全部通过" : `存在 ${fail} 处问题`}，截图见 verify-output/mobile-*.png`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
