import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { PwaRegister } from "@/components/pwa/pwa-register";
import "./globals.css";

const timesNewRoman = localFont({
  src: [
    {
      path: "./fonts/times.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
  fallback: ["Times New Roman", "Georgia", "serif"],
});

const playfairDisplay = localFont({
  src: [
    {
      path: "./fonts/PlayfairDisplay-VariableFont_wght.ttf",
      weight: "400 900",
      style: "normal",
    },
    {
      path: "./fonts/PlayfairDisplay-Italic-VariableFont_wght.ttf",
      weight: "400 900",
      style: "italic",
    },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Playfair Display", "Georgia", "serif"],
});

const jetbrainsMono = localFont({
  src: [
    {
      path: "./fonts/JetBrainsMono-VariableFont_wght.ttf",
      weight: "100 800",
      style: "normal",
    },
    {
      path: "./fonts/JetBrainsMono-Italic-VariableFont_wght.ttf",
      weight: "100 800",
      style: "italic",
    },
  ],
  variable: "--font-mono",
  display: "swap",
  fallback: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
  themeColor: "#2563EB",
};

export const metadata: Metadata = {
  title: "Ruang Pintar - Pendamping Kelas Digital untuk Guru",
  description:
    "Ruang Pintar membantu guru mencatat presensi, merapikan materi, dan merekap nilai kelas dengan tampilan yang terang, jelas, dan ringan.",
  applicationName: "Ruang Pintar",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ruang Pintar",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var p=window.location.pathname;var m=localStorage.getItem("rp-theme");var h=new Date().getHours();var d=p!=="/"&&(m==="dark"||((m==="auto"||!m)&&(h>=18||h<6)));var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"only light";var cs=document.querySelector('meta[name="color-scheme"]');if(cs){cs.setAttribute("content",d?"dark":"only light");}var tc=document.querySelector('meta[name="theme-color"]');if(tc){tc.setAttribute("content",d?"#0B1120":"#2563EB");}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="only light" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${timesNewRoman.variable} ${playfairDisplay.variable} ${jetbrainsMono.variable} min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans text-base leading-normal selection:bg-blue-100 selection:text-blue-900`}
      >
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
