// Type 5 Variation B — "Shimmer"
// Thin progress shimmer across the card background.

interface Props {
  label: string;
}

const JobCard_B = ({ label }: Props) => (
  <div className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))] relative overflow-hidden">
    <div
      className="absolute inset-0 opacity-20"
      style={{
        background: `linear-gradient(90deg, transparent 0%, hsl(var(--amber)) 50%, transparent 100%)`,
        animation: 'shimmer 2s ease-in-out infinite',
        backgroundSize: '200% 100%',
      }}
    />
    <span className="text-[13px] font-sans text-[hsl(var(--text-muted))] relative z-10">{label}</span>
  </div>
);

export default JobCard_B;
