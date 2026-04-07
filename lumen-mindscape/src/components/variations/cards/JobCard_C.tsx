// Type 5 Variation C — "Minimal spinner"
// Tiny amber spinner icon top-right. Card looks normal but faded.
// Least intrusive approach.

interface Props {
  label: string;
}

const JobCard_C = ({ label }: Props) => (
  <div className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))] opacity-60">
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-sans text-[hsl(var(--text-muted))]">{label}</span>
      <div
        className="w-3 h-3 border border-[hsl(var(--amber))] border-t-transparent rounded-full"
        style={{ animation: 'spin 1s linear infinite' }}
      />
    </div>
  </div>
);

export default JobCard_C;
