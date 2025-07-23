import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";

import * as THREE from "three";
import "./dotsLoading.css";

const Dots = () => {
  const groupRef = useRef<THREE.Group>(null);
  const dots = useRef<THREE.Mesh[]>([]);

  const numDots = 1; 
  const radius = 1.5;
  const speed = 8;
  
  const captureInterval = 5; // em segundos
  const lastCaptureTime = useRef(0);
  const invertedPositions = useRef<{x: number, y: number}[]>([]);
  const isMovingToInverted = useRef<boolean[]>([]);
  const angleOffsets = useRef<number[]>([]);
  const isClockwise = useRef<boolean[]>([]);

  useFrame(({ clock }) => {
    const elapsedTime = clock.getElapsedTime();
    let x, y;

    dots.current.forEach((dot, i) => {
      if (dot) {
        if (angleOffsets.current[i] === undefined) {
          angleOffsets.current[i] = 0;
        }
        if (isClockwise.current[i] === undefined) {
          isClockwise.current[i] = true; 
        }
        
        const directionFactor = isClockwise.current[i] ? 1 : -1;
        
        const baseAngle = elapsedTime * speed * directionFactor;
        const angle = baseAngle + angleOffsets.current[i];
        
        const circularX = Math.cos(angle) * radius;
        const circularY = Math.sin(angle) * radius;

        if (elapsedTime - lastCaptureTime.current > captureInterval && !isMovingToInverted.current[i]) {
          invertedPositions.current[i] = { x: -dot.position.x, y: -dot.position.y };
          isMovingToInverted.current[i] = true;
          lastCaptureTime.current = elapsedTime;
          
          isClockwise.current[i] = !isClockwise.current[i];
        }

        if (isMovingToInverted.current[i] && invertedPositions.current[i]) {
          const invertedX = invertedPositions.current[i].x;
          const invertedY = invertedPositions.current[i].y;
          
          const distance = Math.sqrt(
            Math.pow(dot.position.x - invertedX, 2) + 
            Math.pow(dot.position.y - invertedY, 2)
          );
          
          const threshold = 0.050;
          
          if (distance <= threshold) {
            isMovingToInverted.current[i] = false;
            
            const currentAngle = Math.atan2(invertedY, invertedX);
            angleOffsets.current[i] = currentAngle - baseAngle;
            
            x = invertedX;
            y = invertedY;
          } else {
            x = THREE.MathUtils.lerp(dot.position.x, invertedX, 0.05);
            y = THREE.MathUtils.lerp(dot.position.y, invertedY, 0.05);
          }
        } else {
          x = circularX;
          y = circularY;
        }
        
        dot.position.set(x, y, 0);
      }
    });
  }); 

  return (
    <group ref={groupRef}>
      {Array.from({ length: numDots }).map((_, i) => {
        const angle = (i / numDots) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        return (
          <mesh
            key={i}
            position={[x, y, 0]}
            ref={(el) => el && (dots.current[i] = el)}
          >
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial
              color="#a0d8ff"
              emissive="#4080ff"
              emissiveIntensity={2}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
};

export const DotsLoading = () => {
  const cameraPosition = useMemo(() => new THREE.Vector3(0, 0, 5), []);
  
  return (
    <div className="ps2-loader-container">
      <div className="ps2-loader-content">
        <Canvas 
          className="ps2-loader-canvas" 
          camera={{ position: cameraPosition, fov: 90 }}
        >
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} intensity={1} />
          <Dots />
        </Canvas>
        
        <div className="ps2-loader-text">
          <div className="ps2-browser-text">Browser</div>
          <div className="ps2-config-text">System Configuration</div>
        </div>
        
        <div className="ps2-loader-buttons">
          <div className="ps2-enter-button">✕ Enter</div>
          <div className="ps2-version-button">△ Version</div>
        </div>
      </div>
    </div>
  );
};