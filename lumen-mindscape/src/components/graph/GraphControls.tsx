import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function GraphControls() {
  const navigate = useNavigate();

  return (
    <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
      <button
        onClick={() => navigate("/feed")}
        className="p-2 rounded-lg bg-lumen-secondary/80 backdrop-blur border border-border
                   text-lumen-muted hover:text-lumen-primary transition-colors"
        title="Back to feed"
      >
        <ArrowLeft size={18} />
      </button>
    </div>
  );
}
