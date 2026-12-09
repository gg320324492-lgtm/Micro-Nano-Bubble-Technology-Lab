// src/app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import { Noto_Serif_SC, JetBrains_Mono } from "next/font/google";

import SiteHeader from "@/components/SiteHeader";
import SiteFooterNavy from "@/components/SiteFooterNavy";
import MotionSwitch from "@/components/MotionSwitch";
import MotionEnhance from "@/components/MotionEnhance";

const notoSerif = Noto_Serif_SC({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mnb-lab.cn"),
  title: {
    default: "微纳米气泡课题组 | Micro & Nano Bubble Technology Lab",
    template: "%s | 微纳米气泡课题组",
  },
  description:
    "天津大学微纳米气泡课题组，聚焦微纳米气泡技术的机理研究、装备开发与多场景应用，面向饮用水安全、水环境治理、农业增产与智能化工程系统。",
  keywords: [
    "微纳米气泡",
    "micro-nano bubble",
    "天津大学",
    "Tianjin University",
    "水处理",
    "water treatment",
    "臭氧",
    "ozone",
    "饮用水安全",
    "环境治理",
  ],
  authors: [{ name: "天津大学微纳米气泡课题组" }],
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: "https://mnb-lab.cn",
    siteName: "微纳米气泡课题组",
    title: "微纳米气泡课题组 | Micro & Nano Bubble Technology Lab",
    description:
      "聚焦微纳米气泡技术的机理研究、装备开发与多场景应用，面向饮用水安全、环境治理与智能化工程系统。",
    images: [
      {
        url: "/home/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "天津大学微纳米气泡课题组",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "微纳米气泡课题组 | Micro & Nano Bubble Technology Lab",
    description:
      "天津大学微纳米气泡课题组 — 机理研究、装备开发与多场景应用。",
    images: ["/home/og-cover.jpg"],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "ResearchOrganization",
  name: "天津大学微纳米气泡课题组",
  alternateName: "Micro & Nano Bubble Technology Lab, Tianjin University",
  url: "https://mnb-lab.cn",
  logo: "https://mnb-lab.cn/logos/lab.png",
  image: "https://mnb-lab.cn/home/og-cover.jpg",
  description:
    "聚焦微纳米气泡技术的机理研究、装备开发与多场景应用，面向饮用水安全、水环境治理、农业增产与智能化工程系统。",
  address: {
    "@type": "PostalAddress",
    streetAddress: "海河教育园区雅观路135号 天津大学北洋园校区",
    addressLocality: "天津市",
    addressRegion: "津南区",
    postalCode: "300354",
    addressCountry: "CN",
  },
  sameAs: ["https://faculty.tju.edu.cn/226066/zh_CN/index.htm"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className={jetbrainsMono.variable} suppressHydrationWarning>
      <body className={`min-h-dvh flex flex-col antialiased ${notoSerif.className}`} suppressHydrationWarning>
        {/* 主题防闪白：首帧前从 localStorage 读主题并设 data-theme（阻塞执行，避免闪错色）；
            同时设 data-theme-transition="c"（圆形展开，固化），让切换动效首帧即生效。
            动效方案（data-motion）与页眉模式（data-header）同样在首帧前落定，避免切换器状态闪烁。 */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var t=localStorage.getItem("mnb-theme")||(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");d.dataset.theme=t;d.dataset.themeTransition="c";var m=localStorage.getItem("mnb-motion");d.dataset.motion=(m==="off"||m==="base"||m==="full")?m:(window.matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"base");var h=localStorage.getItem("mnb-header");d.dataset.header=(h==="transparent"||h==="solid")?h:"transparent";}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <a href="#main-content" className="skip-to-content">
          跳转到主内容
        </a>
        <SiteHeader />

        {/* ✅ 让所有页面内容也统一居中 + 左右留白（rem 基准，随缩放等比） */}
        <div id="main-content" className="flex-1 pt-[5rem]" role="main">
          {children}
        </div>

        <SiteFooterNavy />

        {/* 动效方案 / 页眉模式切换器（右下角浮层，不影响版式） */}
        <MotionSwitch />
        {/* 「完整」档增强：卡片上浮 + 光标高光 + 按钮磁吸 */}
        <MotionEnhance />
      </body>
    </html>
  );
}

