import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import RoomModel from './RoomModel';
import { products } from '../data/products';
import { Suspense } from 'react';
import EditableProduct from './EditableProduct';
import { useRef } from 'react';

export default function Room3D({
room,
objects = [],
selectedObjectId,
onSelectObject,
onMoveObject,
}) {

// Определяем, какую геометрию нужно показать
const modelType = room?.model ?? 'basic-room';
const orbitControlsRef = useRef (null);

return (
<Canvas camera={{ position: [9, 7, 10], fov: 45 }}>
<color attach="background" args={['#e8e4d9']} />

{/* Освещение */}
<ambientLight intensity={1.8} />
<directionalLight
position={[5, 8, 5]}
intensity={2}
/>

{/* Геометрия комнаты */}
{modelType === 'basic-room' && <RoomModel />}
{/* Предметы пользователя */}
{objects.map((object) => {
const product = products.find(
(item) => item.id === object.productId
);

if (!product?.model3D) return null;

return (
<Suspense key={object.id} fallback={null}>

<EditableProduct
object={object}
product={product}
isSelected={object.id === selectedObjectId}
onSelect={() => onSelectObject?.(object.id)}
onMove={(objectId, newPosition) =>
onMoveObject?.(objectId, newPosition)
}
onDraggingChanged={(isDragging) => {
if (orbitControlsRef.current) {
orbitControlsRef.current.enabled = !isDragging;
}
}}
/>
</Suspense>
);
})}

{/* Диван */}

{/* Управление камерой */}
<OrbitControls
ref = {orbitControlsRef}
enablePan={true}
enableZoom={true}
minDistance={5}
maxDistance={18}
target={[0, 1, 0]}
/>
</Canvas>
);
}