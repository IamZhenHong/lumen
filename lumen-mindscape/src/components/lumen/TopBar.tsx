import { Search, Settings, Network } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface TopBarProps {
  craftName: string;
  onSearchClick: () => void;
  onSettingsClick: () => void;
}

const TopBar = ({ craftName, onSearchClick, onSettingsClick }: TopBarProps) => {
  const navigate = useNavigate();

  return (
    <div className="sticky top-0 z-30 h-11 bg-background flex items-center justify-between px-4">
      <span className="font-serif text-[15px] text-lumen-text-secondary">Lumen</span>
      <div className="flex items-center gap-4">
        <button onClick={onSearchClick} className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
          <Search size={16} />
        </button>
        <button
          onClick={() => navigate("/graph")}
          className="p-2 rounded-lg text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"
          title="Knowledge Graph"
        >
          <Network size={16} />
        </button>
        <span className="text-[12px] text-lumen-text-secondary cursor-pointer">{craftName}</span>
        <button onClick={onSettingsClick} className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
          <Settings size={16} />
        </button>
      </div>
    </div>
  );
};

export default TopBar;
