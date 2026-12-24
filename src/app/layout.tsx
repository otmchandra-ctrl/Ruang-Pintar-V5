import type { Metadata } from "next";
import localFont from "next/font/local";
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

export const metadata: Metadata = {
  title: "Ruang Pintar - Pendamping Kelas Digital untuk Guru",
  description:
    "Ruang Pintar membantu guru mencatat presensi, merapikan materi, dan merekap nilai kelas dengan tampilan yang terang, jelas, dan ringan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body
        className={`${timesNewRoman.variable} ${playfairDisplay.variable} ${jetbrainsMono.variable} min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans text-base leading-normal selection:bg-blue-100 selection:text-blue-900`}
      >
        {children}
      </body>
    </html>
  );
}
