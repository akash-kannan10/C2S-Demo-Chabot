import React from 'react';

interface PulseIndicatorProps {
  active: boolean;
}

export const PulseIndicator: React.FC<PulseIndicatorProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-20"></span>
      <span className="animate-ping absolute inline-flex h-[80%] w-[80%] rounded-full bg-teal-400 opacity-30 animation-delay-200"></span>
    </div>
  );
};