import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import RoomModel from './RoomModel';

export default function Room3D() {
return (
<Canvas camera={{ position: [9, 7, 10], fov: 45 }}>
<color attach="background" args={['#e8e4d9']} />

{/* Освещение */}
<ambientLight intensity={1.8} />
<directionalLight
position={[5, 8, 5]}
intensity={2}
/>

{/* Комната */}
<RoomModel />

{/* Управление камерой */}
<OrbitControls
enablePan={true}
enableZoom={true}
minDistance={5}
maxDistance={18}
target={[0, 1, 0]}
/>
</Canvas>
);
}
