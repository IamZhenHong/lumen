interface JobCardProps {
  label: string;
}

const JobCard = ({ label }: JobCardProps) => (
  <div className="bg-card rounded-lg p-3.5 border-[0.5px] border-border animate-pulse-amber">
    <span className="text-[13px] text-lumen-text-muted">{label}</span>
  </div>
);

export default JobCard;
