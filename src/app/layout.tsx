import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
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
        className={`${dmSans.variable} ${jetbrainsMono.variable} min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans text-base leading-normal selection:bg-blue-100 selection:text-blue-900`}
      >
        {children}
      </body>
    </html>
  );
}
