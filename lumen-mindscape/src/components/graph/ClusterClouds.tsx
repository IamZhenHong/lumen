import { useMemo } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

export function ClusterClouds() {
  const clusters = useGraphStore((s) => s.clusters);
  const loadedNeighborhoods = useGraphStore((s) => s.loadedNeighborhoods);

  const cloudTexture = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(
      size / 2, size / 2, 0,
      size / 2, size / 2, size / 2
    );
    gradient.addColorStop(0, "rgba(26, 22, 16, 0.35)");
    gradient.addColorStop(0.6, "rgba(26, 22, 16, 0.15)");
    gradient.addColorStop(1, "rgba(26, 22, 16, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }, []);

  const unloadedClusters = clusters.filter(
    (c) => !loadedNeighborhoods.has(c.id)
  );

  return (
    <group>
      {unloadedClusters.map((cluster) => {
        const scale = Math.max(3, Math.sqrt(cluster.node_count) * 2);
        return (
          <sprite
            key={cluster.id}
            position={[cluster.centroid[0], cluster.centroid[1], -0.5]}
            scale={[scale, scale, 1]}
          >
            <spriteMaterial
              map={cloudTexture}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        );
      })}
    </group>
  );
}
