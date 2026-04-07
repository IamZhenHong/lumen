import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

interface GraphCanvasProps {
  children: React.ReactNode;
}

export function GraphCanvas({ children }: GraphCanvasProps) {
  const controlsRef = useRef<any>(null);

  return (
    <Canvas
      camera={{ position: [50, 50, 80], fov: 50, near: 0.1, far: 500 }}
      gl={{ antialias: true, alpha: false }}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color("#0D0C0A"));
      }}
      style={{ background: "#0D0C0A" }}
    >
      <ambientLight intensity={0.4} />
      <OrbitControls
        ref={controlsRef}
        enableRotate={true}
        maxPolarAngle={Math.PI / 6}
        minPolarAngle={0}
        enableDamping
        dampingFactor={0.1}
        minDistance={5}
        maxDistance={120}
        target={[50, 50, 0]}
      />
      {children}
    </Canvas>
  );
}
