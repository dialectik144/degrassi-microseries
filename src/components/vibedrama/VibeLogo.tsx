"use client";

import React from "react";

interface VibeLogoProps {
  compact?: boolean;
}

export const VibeLogo: React.FC<VibeLogoProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[#C8FF2E] text-[#0B0A0F] shadow-[0_0_24px_rgba(200,255,46,0.28)]">
        <svg
          viewBox="0 0 24 24"
          className="h-4.5 w-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 6l7.2 12.5a.9.9 0 0 0 1.6 0L20 6" />
          <path d="M9.5 6h5" />
        </svg>
      </div>
      {!compact && (
        <div className="flex items-baseline gap-1">
          <span className="text-[19px] font-black tracking-tight text-[#F7F5F0]">
            VIBE
          </span>
          <span className="font-serif-drama italic text-[20px] font-bold text-[#C8FF2E] tracking-tight">
            Drama
          </span>
        </div>
      )}
    </div>
  );
};
