import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchGraphOverview, fetchCurrentFocus, fetchNeighborhood } from "@/lib/api";
import { useGraphStore } from "@/stores/graphStore";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { ClusterClouds } from "@/components/graph/ClusterClouds";
import { CaptureNodes } from "@/components/graph/CaptureNodes";
import { ConceptNodes } from "@/components/graph/ConceptNodes";
import { BridgeNodes } from "@/components/graph/BridgeNodes";
import { ConnectionEdges } from "@/components/graph/ConnectionEdges";
import { ConceptEdges } from "@/components/graph/ConceptEdges";
import { NodeLabels } from "@/components/graph/NodeLabels";
import { ZoomController } from "@/components/graph/ZoomController";
import { GraphInteraction } from "@/components/graph/GraphInteraction";
import { GraphFilters } from "@/components/graph/GraphFilters";
import { GraphFocusIndicator } from "@/components/graph/GraphFocusIndicator";
import { GraphControls } from "@/components/graph/GraphControls";
import { GraphDetailPanel } from "@/components/graph/GraphDetailPanel";

export default function Graph() {
  const [searchParams] = useSearchParams();
  const focusCaptureId = searchParams.get("focus");

  const setOverview = useGraphStore((s) => s.setOverview);
  const setFocusNodes = useGraphStore((s) => s.setFocusNodes);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ["graph", "overview"],
    queryFn: fetchGraphOverview,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const { data: focusData } = useQuery({
    queryKey: ["graph", "current-focus"],
    queryFn: () => fetchCurrentFocus(),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  // Merge overview into store
  useEffect(() => {
    if (overview) setOverview(overview);
  }, [overview, setOverview]);

  // Merge focus data and mark focus nodes
  useEffect(() => {
    if (focusData) {
      mergeNeighborhood("focus", focusData);
      const ids = focusData.captures.map((c) => c.id);
      setFocusNodes(ids);
    }
  }, [focusData, mergeNeighborhood, setFocusNodes]);

  // Handle ?focus=captureId from feed navigation
  useEffect(() => {
    if (focusCaptureId) {
      fetchNeighborhood(focusCaptureId, "capture", 1).then((data) => {
        mergeNeighborhood(focusCaptureId, data);
        setSelectedNode(focusCaptureId, "capture");
      });
    }
  }, [focusCaptureId, mergeNeighborhood, setSelectedNode]);

  if (overviewLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#0D0C0A]">
        <div className="text-lumen-secondary font-serif text-lg animate-pulse-amber">
          Mapping your knowledge landscape...
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#0D0C0A]">
      {/* Three.js Canvas */}
      <div
        className="absolute inset-0 transition-all duration-300"
        style={{ right: selectedNodeId ? 320 : 0 }}
      >
        <GraphCanvas>
          <ClusterClouds />
          <CaptureNodes />
          <ConceptNodes />
          <BridgeNodes />
          <ConnectionEdges />
          <ConceptEdges />
          <NodeLabels />
          <ZoomController />
          <GraphInteraction />
        </GraphCanvas>
      </div>

      {/* HTML Overlays */}
      <GraphFilters />
      <GraphFocusIndicator />
      <GraphControls />

      {/* Detail Panel */}
      {selectedNodeId && <GraphDetailPanel />}
    </div>
  );
}
