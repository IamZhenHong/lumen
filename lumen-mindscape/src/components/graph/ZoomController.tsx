import { useRef, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGraphStore } from "@/stores/graphStore";
import { fetchNeighborhood } from "@/lib/api";

const NEAR_THRESHOLD = 15;

export function ZoomController() {
  const { camera } = useThree();
  const clusters = useGraphStore((s) => s.clusters);
  const loadedNeighborhoods = useGraphStore((s) => s.loadedNeighborhoods);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const setCameraZoom = useGraphStore((s) => s.setCameraZoom);

  const fetchingRef = useRef<Set<string>>(new Set());

  const loadCluster = useCallback(
    async (clusterId: string) => {
      if (fetchingRef.current.has(clusterId)) return;
      fetchingRef.current.add(clusterId);
      try {
        const data = await fetchNeighborhood(clusterId, "cluster", 2);
        mergeNeighborhood(clusterId, data);
      } catch (err) {
        console.error(`Failed to load cluster ${clusterId}:`, err);
      } finally {
        fetchingRef.current.delete(clusterId);
      }
    },
    [mergeNeighborhood]
  );

  useFrame(() => {
    const zoom = camera.position.z;
    setCameraZoom(zoom);

    for (const cluster of clusters) {
      if (loadedNeighborhoods.has(cluster.id)) continue;

      const dx = camera.position.x - cluster.centroid[0];
      const dy = camera.position.y - cluster.centroid[1];
      const dist = Math.sqrt(dx * dx + dy * dy + zoom * zoom);

      if (dist < NEAR_THRESHOLD * 2) {
        loadCluster(cluster.id);
      }
    }
  });

  return null;
}
