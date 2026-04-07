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
      {/* Lighting — warm and directional for depth */}
      <ambientLight intensity={0.5} color="#E8DCC8" />
      <directionalLight position={[50, 80, 60]} intensity={0.4} color="#C9A84C" />
      <pointLight position={[50, 50, 30]} intensity={0.3} color="#A09080" distance={100} />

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
        mouseButtons={{
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        }}
      />
      {children}
    </Canvas>
  );
}
