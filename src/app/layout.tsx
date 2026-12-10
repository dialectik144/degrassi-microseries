import type { Metadata } from "next";
import {
  IBM_Plex_Mono,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const playfairDrama = Playfair_Display({
  variable: "--font-serif-drama",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "VibeDrama — Original Vertical Drama Streaming & Showrunner Studio",
  description:
    "Watch serialized 60-second vertical real-life dramas and build your own shows with VibeDrama's built-in Cast Web, Script & MP4 Clip Studio, and $0 Free Tier Gemini TTS.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${playfairDrama.variable} ${ibmPlexMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-[#07070B] text-white font-sans selection:bg-[#FF3B6B]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
