// Task 5: Connection Card Animations
// Three arrival animations + three commit animations

import { useState, useCallback } from 'react';

// ARRIVAL ANIMATIONS

interface ArrivalProps {
  children: React.ReactNode;
  variant: 'A' | 'B' | 'C';
  playing: boolean;
}

export const ConnectionArrival = ({ children, variant, playing }: ArrivalProps) => {
  if (!playing) return null;

  const styles: Record<string, React.CSSProperties> = {
    A: {
      animation: 'arrivalSlideDown 300ms ease-out forwards',
    },
    B: {
      animation: 'arrivalFadeIn 500ms ease-out forwards',
    },
    C: {
      // Instant appear with glow
    },
  };

  if (variant === 'C') {
    return (
      <div className="relative">
        <div
          className="absolute left-0 top-0 bottom-0 w-[3px] rounded-full bg-[hsl(var(--amber))]"
          style={{
            animation: 'glowFade 2s ease-out forwards',
            boxShadow: '0 0 12px 2px hsl(var(--amber))',
          }}
        />
        {children}
      </div>
    );
  }

  if (variant === 'B') {
    return (
      <div style={{ animation: 'arrivalFadeIn 500ms ease-out forwards' }}>
        <div className="relative">
          <div
            className="absolute left-0 top-0 w-[3px] bg-[hsl(var(--amber))]"
            style={{ animation: 'borderDraw 400ms ease-out 100ms forwards', height: 0 }}
          />
          <div style={{ opacity: 0, animation: 'arrivalFadeIn 500ms ease-out forwards' }}>
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles[variant]}>
      <div className="relative">
        <div
          className="absolute -left-1 top-2 w-[6px] h-[6px] rounded-full bg-[hsl(var(--amber))]"
          style={{ animation: 'dotPulse 600ms ease-in-out forwards' }}
        />
        {children}
      </div>
    </div>
  );
};

// COMMIT ANIMATIONS

interface CommitCardProps {
  variant: 1 | 2 | 3;
  committed: boolean;
  children: React.ReactNode;
}

export const CommitAnimation = ({ variant, committed, children }: CommitCardProps) => {
  if (variant === 1) {
    return (
      <div
        className="transition-all duration-300"
        style={{
          borderStyle: committed ? 'solid' : 'dashed',
          opacity: committed ? 1 : 0.7,
        }}
      >
        {children}
      </div>
    );
  }

  if (variant === 2) {
    return (
      <div
        className="transition-all duration-400 relative"
        style={{
          backgroundColor: committed ? 'hsl(var(--bg-tertiary))' : undefined,
        }}
      >
        {children}
        {committed && (
          <span
            className="absolute bottom-2 right-3 text-[10px] font-sans text-[hsl(var(--success))]"
            style={{ animation: 'arrivalFadeIn 300ms ease-out forwards' }}
          >
            committed
          </span>
        )}
      </div>
    );
  }

  // Variant 3: reflow
  return (
    <div
      className="transition-all duration-500"
      style={{
        borderLeftWidth: committed ? '0px' : '3px',
        borderLeftColor: committed ? 'transparent' : 'hsl(var(--amber))',
      }}
    >
      {children}
    </div>
  );
};

// Demo wrapper with replay buttons
interface AnimationDemoProps {
  label: string;
  description: string;
  children: (playing: boolean, onReplay: () => void) => React.ReactNode;
}

export const AnimationDemo = ({ label, description, children }: AnimationDemoProps) => {
  const [playing, setPlaying] = useState(true);
  const [key, setKey] = useState(0);

  const onReplay = useCallback(() => {
    setPlaying(false);
    setTimeout(() => {
      setKey((k) => k + 1);
      setPlaying(true);
    }, 50);
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-[13px] font-sans font-medium text-[hsl(var(--text-primary))]">{label}</h4>
          <p className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{description}</p>
        </div>
        <button
          onClick={onReplay}
          className="text-[11px] font-sans text-[hsl(var(--amber))] border border-[hsl(var(--amber-dim))] rounded px-2 py-1 hover:opacity-80 transition-opacity"
        >
          Replay
        </button>
      </div>
      <div key={key}>{children(playing, onReplay)}</div>
    </div>
  );
};
