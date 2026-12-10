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
  title: "VibeDrama — Interactive Serialized Drama & Writers' Room",
  description:
    "Watch grounded 9:16 serialized dramas where your cliffhanger decisions permanently bend the cast tension web—plus a built-in Writers' Room with MP4 clip uploads and $0 Free Tier Gemini TTS.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${playfairDrama.variable} ${ibmPlexMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-[#0B0A0F] text-[#F7F5F0] font-sans selection:bg-[#C8FF2E]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
