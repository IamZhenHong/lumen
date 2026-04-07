import { useEffect, useMemo, useCallback, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import ForceGraph3D, { type ForceGraphMethods } from "react-force-graph-3d";
import * as THREE from "three";
// @ts-ignore - three/examples not typed
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";
import { fetchGraphOverview, fetchCurrentFocus, fetchNeighborhood } from "@/lib/api";
import { useGraphStore } from "@/stores/graphStore";
import { GraphDetailPanel } from "@/components/graph/GraphDetailPanel";
import { ArrowLeft, Sparkles, Eye, EyeOff } from "lucide-react";

// ── Color palette ────────────────────────────────────────────────
const COLORS = {
  bg: "#0D0C0A",
  captureRecent: "#C9A84C",
  captureDormant: "#605850",
  captureSelected: "#EDE8E0",
  concept: "#A09080",
  conceptFrontier: "#C9A84C",
  bridge: "#D4B85A",
  edgeWeak: "#352D1E",
  edgeStrong: "#7A6530",
  edgeAnalogical: "#B8963E",
  dimmed: "#1A1610",
};

const ANALOGICAL_TYPES = new Set(["instances_of", "parallel"]);

interface GraphNode {
  id: string;
  name: string;
  type: "capture" | "concept" | "bridge";
  val: number; // node size
  color: string;
  category?: string;
  recency_score?: number;
  is_frontier?: boolean;
  x?: number;
  y?: number;
  z?: number;
}

interface GraphLink {
  source: string;
  target: string;
  connection_type?: string;
  strength?: number;
  color: string;
  width: number;
  particles?: number;
  particleSpeed?: number;
}

export default function Graph() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const focusCaptureId = searchParams.get("focus");
  const fgRef = useRef<ForceGraphMethods>();
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [bloomAdded, setBloomAdded] = useState(false);

  const setOverview = useGraphStore((s) => s.setOverview);
  const setFocusNodes = useGraphStore((s) => s.setFocusNodes);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const focusHighlight = useGraphStore((s) => s.focusHighlight);
  const focusNodeIds = useGraphStore((s) => s.focusNodeIds);
  const toggleFocusHighlight = useGraphStore((s) => s.toggleFocusHighlight);

  // ── Data fetching ──────────────────────────────────────────────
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

  useEffect(() => {
    if (overview) setOverview(overview);
  }, [overview, setOverview]);

  useEffect(() => {
    if (focusData) {
      mergeNeighborhood("focus", focusData);
      setFocusNodes(focusData.captures.map((c) => c.id));
    }
  }, [focusData, mergeNeighborhood, setFocusNodes]);

  useEffect(() => {
    if (focusCaptureId) {
      fetchNeighborhood(focusCaptureId, "capture", 1).then((data) => {
        mergeNeighborhood(focusCaptureId, data);
        setSelectedNode(focusCaptureId, "capture");
      });
    }
  }, [focusCaptureId, mergeNeighborhood, setSelectedNode]);

  // ── Window resize ──────────────────────────────────────────────
  useEffect(() => {
    const onResize = () => setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // ── Add bloom postprocessing ───────────────────────────────────
  useEffect(() => {
    if (bloomAdded || !fgRef.current) return;
    const renderer = fgRef.current.renderer();
    const scene = fgRef.current.scene();
    const camera = fgRef.current.camera();
    if (!renderer || !scene || !camera) return;

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.5,  // strength
      0.4,  // radius
      0.2   // threshold
    );

    const composer = fgRef.current.postProcessingComposer();
    composer.addPass(bloomPass);
    setBloomAdded(true);
  }, [bloomAdded, overview]);

  // ── Build graph data ───────────────────────────────────────────
  const graphData = useMemo(() => {
    if (!overview) return { nodes: [], links: [] };

    const nodes: GraphNode[] = [];
    const links: GraphLink[] = [];
    const nodeIds = new Set<string>();

    // Add landmark captures as nodes
    for (const lm of overview.landmarks) {
      const recency = lm.recency_score ?? 0;
      const isFocus = focusHighlight && focusNodeIds.size > 0 ? focusNodeIds.has(lm.id) : true;
      const isSelected = lm.id === selectedNodeId;

      let color = lerpColor(COLORS.captureDormant, COLORS.captureRecent, recency);
      if (isSelected) color = COLORS.captureSelected;
      if (!isFocus && !isSelected) color = COLORS.dimmed;

      nodes.push({
        id: lm.id,
        name: lm.title || "Untitled",
        type: "capture",
        val: 4 + (lm.access_count || 0) * 0.5,
        color,
        category: lm.category || undefined,
        recency_score: recency,
      });
      nodeIds.add(lm.id);
    }

    // Add bridge concepts
    for (const bridge of overview.bridges) {
      nodes.push({
        id: bridge.id,
        name: bridge.name,
        type: "bridge",
        val: 2 + bridge.bridge_score * 3,
        color: COLORS.bridge,
      });
      nodeIds.add(bridge.id);

      // Link bridges to their parent captures (if those captures are landmarks)
      for (const capId of bridge.community_ids) {
        // Find a landmark in this community
        const landmark = overview.landmarks.find((l) => l.cluster_id === capId);
        if (landmark && nodeIds.has(landmark.id)) {
          links.push({
            source: bridge.id,
            target: landmark.id,
            strength: 0.3,
            color: COLORS.bridge + "40",
            width: 0.3,
          });
        }
      }
    }

    // Add loaded neighborhood captures
    const allCaptures = useGraphStore.getState().allCaptures;
    for (const [id, cap] of allCaptures) {
      if (nodeIds.has(id)) continue;
      const isFocus = focusHighlight && focusNodeIds.size > 0 ? focusNodeIds.has(id) : true;
      let color = lerpColor(COLORS.captureDormant, COLORS.captureRecent, cap.recency_score);
      if (!isFocus) color = COLORS.dimmed;

      nodes.push({
        id,
        name: cap.title || "Untitled",
        type: "capture",
        val: 3 + (cap.access_count || 0) * 0.5,
        color,
        category: cap.category || undefined,
        recency_score: cap.recency_score,
      });
      nodeIds.add(id);
    }

    // Add loaded concepts
    const allConcepts = useGraphStore.getState().allConcepts;
    for (const [id, concept] of allConcepts) {
      if (nodeIds.has(id)) continue;
      nodes.push({
        id,
        name: concept.name,
        type: "concept",
        val: 1.5,
        color: concept.is_frontier ? COLORS.conceptFrontier : COLORS.concept,
        is_frontier: concept.is_frontier,
      });
      nodeIds.add(id);

      // Link concept to parent captures
      for (const capId of concept.parent_capture_ids) {
        if (nodeIds.has(capId)) {
          links.push({
            source: id,
            target: capId,
            color: COLORS.concept + "30",
            width: 0.2,
          });
        }
      }
    }

    // Add edges between captures (connections)
    for (const edge of overview.landmark_edges) {
      if (!nodeIds.has(edge.source_id) || !nodeIds.has(edge.target_id)) continue;
      const isAnalogical = ANALOGICAL_TYPES.has(edge.connection_type);
      links.push({
        source: edge.source_id,
        target: edge.target_id,
        connection_type: edge.connection_type,
        strength: edge.strength,
        color: isAnalogical ? COLORS.edgeAnalogical : lerpColor(COLORS.edgeWeak, COLORS.edgeStrong, edge.strength),
        width: 0.5 + edge.strength * 1.5,
        particles: isAnalogical ? 3 : 1,
        particleSpeed: 0.005 + edge.strength * 0.01,
      });
    }

    // Add loaded connection edges
    const allConnections = useGraphStore.getState().allConnections;
    const existingEdges = new Set(links.map((l) => `${typeof l.source === 'string' ? l.source : ''}:${typeof l.target === 'string' ? l.target : ''}`));
    for (const conn of allConnections) {
      const key = `${conn.source_id}:${conn.target_id}`;
      if (existingEdges.has(key)) continue;
      if (!nodeIds.has(conn.source_id) || !nodeIds.has(conn.target_id)) continue;
      const isAnalogical = ANALOGICAL_TYPES.has(conn.connection_type);
      links.push({
        source: conn.source_id,
        target: conn.target_id,
        connection_type: conn.connection_type,
        strength: conn.strength,
        color: isAnalogical ? COLORS.edgeAnalogical : lerpColor(COLORS.edgeWeak, COLORS.edgeStrong, conn.strength),
        width: 0.5 + conn.strength * 1.5,
        particles: isAnalogical ? 3 : 1,
        particleSpeed: 0.005 + conn.strength * 0.01,
      });
    }

    return { nodes, links };
  }, [overview, selectedNodeId, focusHighlight, focusNodeIds]);

  // ── Node click handler ─────────────────────────────────────────
  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedNode(node.id, node.type === "capture" ? "capture" : "concept");

    if (node.type === "capture") {
      fetchNeighborhood(node.id, "capture", 1).then((data) => {
        mergeNeighborhood(node.id, data);
      }).catch(console.error);
    }

    // Fly camera to node
    if (fgRef.current) {
      const distance = 60;
      const pos = node as any;
      fgRef.current.cameraPosition(
        { x: pos.x, y: pos.y, z: pos.z + distance },
        { x: pos.x, y: pos.y, z: pos.z },
        1000
      );
    }
  }, [setSelectedNode, mergeNeighborhood]);

  // ── Custom node rendering ──────────────────────────────────────
  const nodeThreeObject = useCallback((node: GraphNode) => {
    const isSelected = node.id === selectedNodeId;
    const group = new THREE.Group();

    if (node.type === "capture") {
      const geo = new THREE.SphereGeometry(isSelected ? 1.8 : 1.2, 24, 24);
      const mat = new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: isSelected ? 0.8 : 0.3,
        roughness: 0.4,
        metalness: 0.1,
        transparent: true,
        opacity: 0.95,
      });
      group.add(new THREE.Mesh(geo, mat));

      // Outer glow ring for selected
      if (isSelected) {
        const ringGeo = new THREE.RingGeometry(2.2, 2.6, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: COLORS.captureRecent,
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
        });
        group.add(new THREE.Mesh(ringGeo, ringMat));
      }
    } else if (node.type === "bridge") {
      const geo = new THREE.OctahedronGeometry(1.0, 1);
      const mat = new THREE.MeshStandardMaterial({
        color: COLORS.bridge,
        emissive: COLORS.bridge,
        emissiveIntensity: 0.5,
        roughness: 0.3,
        metalness: 0.3,
        transparent: true,
        opacity: 0.95,
      });
      group.add(new THREE.Mesh(geo, mat));
    } else {
      // Concept nodes — small glowing spheres
      const geo = new THREE.SphereGeometry(0.5, 12, 12);
      const mat = new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: node.is_frontier ? 0.6 : 0.2,
        roughness: 0.6,
        transparent: true,
        opacity: 0.8,
      });
      group.add(new THREE.Mesh(geo, mat));
    }

    return group;
  }, [selectedNodeId]);

  // ── Node label ─────────────────────────────────────────────────
  const nodeLabel = useCallback((node: GraphNode) => {
    const typeLabel = node.type === "bridge" ? "Bridge Concept"
      : node.type === "concept" ? "Concept"
      : node.category || "Capture";

    return `
      <div style="
        background: rgba(13,12,10,0.92);
        border: 1px solid rgba(201,168,76,0.3);
        border-radius: 8px;
        padding: 8px 12px;
        font-family: 'Inter', sans-serif;
        max-width: 220px;
        backdrop-filter: blur(8px);
      ">
        <div style="font-size: 11px; color: #A09080; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">
          ${typeLabel}
        </div>
        <div style="font-size: 14px; color: #EDE8E0; font-family: 'Playfair Display', serif;">
          ${node.name}
        </div>
      </div>
    `;
  }, []);

  // ── Loading state ──────────────────────────────────────────────
  if (overviewLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0D0C0A] gap-4">
        <div className="relative">
          <Sparkles size={32} className="text-amber animate-pulse-amber" />
        </div>
        <div className="text-lumen-secondary font-serif text-lg">
          Mapping your knowledge landscape...
        </div>
        <div className="text-lumen-muted text-xs font-sans">
          Analyzing connections between your captures
        </div>
      </div>
    );
  }

  // ── Empty state ────────────────────────────────────────────────
  if (!overview || (overview.landmarks.length === 0 && overview.bridges.length === 0)) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0D0C0A] gap-6">
        <Sparkles size={40} className="text-lumen-muted" />
        <div className="text-center max-w-md space-y-3">
          <h2 className="text-lumen-primary font-serif text-xl">Your knowledge landscape is empty</h2>
          <p className="text-lumen-secondary text-sm leading-relaxed">
            The graph visualizes connections between your captures. Add a few more captures to the feed
            and the landscape will begin to take shape — dense where your understanding is deep,
            sparse at the frontier.
          </p>
          <p className="text-lumen-muted text-xs">
            You need at least 2 captures with detected connections for the graph to appear.
          </p>
        </div>
        <button
          onClick={() => navigate("/feed")}
          className="mt-4 px-4 py-2 rounded-lg border border-border text-sm text-lumen-secondary
                     hover:text-lumen-primary hover:border-amber-dim transition-colors font-sans"
        >
          Back to feed
        </button>
      </div>
    );
  }

  const panelOpen = !!selectedNodeId;
  const graphWidth = panelOpen ? dimensions.width - 360 : dimensions.width;

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#0D0C0A]">
      {/* Force Graph */}
      <div className="absolute inset-0 transition-all duration-500" style={{ right: panelOpen ? 360 : 0 }}>
        <ForceGraph3D
          ref={fgRef}
          width={graphWidth}
          height={dimensions.height}
          graphData={graphData}
          backgroundColor={COLORS.bg}
          // Node rendering
          nodeThreeObject={nodeThreeObject}
          nodeLabel={nodeLabel}
          nodeVal="val"
          onNodeClick={handleNodeClick}
          // Link rendering
          linkColor="color"
          linkWidth="width"
          linkOpacity={0.7}
          linkDirectionalParticles="particles"
          linkDirectionalParticleSpeed="particleSpeed"
          linkDirectionalParticleWidth={0.8}
          linkDirectionalParticleColor="color"
          linkCurvature={0.1}
          // Physics
          d3AlphaDecay={0.02}
          d3VelocityDecay={0.3}
          warmupTicks={80}
          cooldownTicks={200}
          // Camera
          enableNavigationControls
          showNavInfo={false}
          // Click on background to deselect
          onBackgroundClick={() => setSelectedNode(null, null)}
        />
      </div>

      {/* ── Top bar overlay ─────────────────────────────────────── */}
      <div className="absolute top-0 left-0 right-0 z-10 pointer-events-none">
        <div className="flex items-center justify-between p-4">
          {/* Left: back + title */}
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              onClick={() => navigate("/feed")}
              className="p-2 rounded-lg bg-[#0D0C0A]/70 backdrop-blur border border-[#252018]
                         text-lumen-muted hover:text-lumen-primary transition-all hover:border-[#7A6530]"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="bg-[#0D0C0A]/70 backdrop-blur rounded-lg border border-[#252018] px-3 py-1.5">
              <span className="text-sm font-serif text-lumen-primary">Knowledge Landscape</span>
              <span className="text-xs text-lumen-muted ml-2">
                {overview.landmarks.length} captures
                {overview.bridges.length > 0 && ` · ${overview.bridges.length} bridges`}
              </span>
            </div>
          </div>

          {/* Right: focus toggle */}
          {focusNodeIds.size > 0 && (
            <button
              onClick={toggleFocusHighlight}
              className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-lg
                         bg-[#0D0C0A]/70 backdrop-blur border border-[#252018]
                         text-sm transition-all hover:border-[#7A6530]"
            >
              {focusHighlight ? (
                <>
                  <Eye size={14} className="text-amber" />
                  <span className="text-lumen-secondary">Focus</span>
                </>
              ) : (
                <>
                  <EyeOff size={14} className="text-lumen-muted" />
                  <span className="text-lumen-muted">All</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* ── Legend overlay ──────────────────────────────────────── */}
      <div className="absolute bottom-4 left-4 z-10 bg-[#0D0C0A]/70 backdrop-blur rounded-lg
                      border border-[#252018] px-3 py-2.5 space-y-1.5">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS.captureRecent }} />
          <span className="text-xs text-lumen-muted">Recent capture</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS.captureDormant }} />
          <span className="text-xs text-lumen-muted">Older capture</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS.bridge }} />
          <span className="text-xs text-lumen-muted">Bridge concept</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS.concept }} />
          <span className="text-xs text-lumen-muted">Concept</span>
        </div>
        <div className="flex items-center gap-2 pt-1 border-t border-[#252018]">
          <div className="w-4 h-0.5" style={{ background: COLORS.edgeAnalogical }} />
          <span className="text-xs text-lumen-muted">Analogical edge</span>
        </div>
      </div>

      {/* ── Detail Panel ───────────────────────────────────────── */}
      {panelOpen && (
        <div className="absolute top-0 right-0 bottom-0 w-[360px] z-20 animate-slide-in-right">
          <GraphDetailPanel />
        </div>
      )}
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────

function lerpColor(a: string, b: string, t: number): string {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  ca.lerp(cb, Math.max(0, Math.min(1, t)));
  return "#" + ca.getHexString();
}
