import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

function Room() {
return (
<>
{/* Освещение */}
<ambientLight intensity={1.8} />
<directionalLight
position={[5, 8, 5]}
intensity={2}
/>

{/* Пол */}
<mesh
rotation={[-Math.PI / 2, 0, 0]}
position={[0, 0, 0]}
>
<planeGeometry args={[8, 7]} />
<meshStandardMaterial color="#b9a58c" />
</mesh>

{/* Задняя стена */}
<mesh position={[0, 2, -3.5]}>
<boxGeometry args={[8, 4, 0.15]} />
<meshStandardMaterial color="#eeeae2" />
</mesh>

{/* Левая стена */}
<mesh position={[-4, 2, 0]}>
<boxGeometry args={[0.15, 4, 7]} />
<meshStandardMaterial color="#e5e0d7" />
</mesh>

{/* Правая стена */}
<mesh position={[4, 2, 0]}>
<boxGeometry args={[0.15, 4, 7]} />
<meshStandardMaterial color="#e5e0d7" />
</mesh>

{/* Окно */}
<mesh position={[0, 2.3, -3.4]}>
<boxGeometry args={[2.5, 1.7, 0.04]} />
<meshStandardMaterial
color="#a9c9d2"
emissive="#456879"
emissiveIntensity={0.2}
/>
</mesh>

{/* Верхняя рама окна */}
<mesh position={[0, 3.18, -3.36]}>
<boxGeometry args={[2.7, 0.08, 0.08]} />
<meshStandardMaterial color="#ffffff" />
</mesh>

{/* Нижняя рама окна */}
<mesh position={[0, 1.42, -3.36]}>
<boxGeometry args={[2.7, 0.08, 0.08]} />
<meshStandardMaterial color="#ffffff" />
</mesh>

{/* Боковые части рамы */}
{[-1.3, 1.3].map((x) => (
<mesh key={x} position={[x, 2.3, -3.36]}>
<boxGeometry args={[0.08, 1.8, 0.08]} />
<meshStandardMaterial color="#ffffff" />
</mesh>
))}
</>
);
}

export default function Room3D() {
return (
<Canvas camera={{ position: [9, 7, 10], fov: 45 }}>
<color attach="background" args={['#e8e4d9']} />

<Room />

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
