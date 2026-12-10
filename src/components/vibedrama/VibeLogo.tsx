"use client";

import React from "react";

interface VibeLogoProps {
  compact?: boolean;
}

export const VibeLogo: React.FC<VibeLogoProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-2 select-none">
      <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF3B6B] via-[#D946EF] to-[#7C3AED] shadow-[0_0_20px_rgba(255,59,107,0.35)]">
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4.5 6.5L11.2 18.5a.9.9 0 0 0 1.6 0L19.5 6.5" />
          <circle cx="12" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </div>
      {!compact && (
        <span className="text-[19px] font-extrabold tracking-tight text-white">
          Vibe
          <span className="bg-gradient-to-r from-[#FF3B6B] to-[#C084FC] bg-clip-text text-transparent">
            Drama
          </span>
        </span>
      )}
    </div>
  );
};
