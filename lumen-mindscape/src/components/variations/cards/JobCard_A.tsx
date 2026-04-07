// Type 5 Variation A — "Pulsing border"
// Pulsing amber border. "Researching..." with animated dots.

import { useState, useEffect } from 'react';

interface Props {
  label: string;
}

const JobCard_A = ({ label }: Props) => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '' : d + '.'));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--amber-dim))]"
      style={{
        animation: 'pulse-amber 2s ease-in-out infinite',
      }}
    >
      <span className="text-[13px] font-sans text-[hsl(var(--text-muted))]">
        {label}{dots}
      </span>
    </div>
  );
};

export default JobCard_A;
