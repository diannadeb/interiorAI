import { Canvas } from '@react-three/fiber';
import { OrbitControls, TransformControls } from '@react-three/drei';
import RoomModel from './RoomModel';
import ProductModel from './ProductModel';
import { products } from '../data/products';
import { Suspense } from 'react';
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
const objectRefs = useRef ({});
const orbitControlsRef = useRef ();
const selectedObject = objects.find(
(object) => object.id === selectedObjectId
);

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
    <Suspense fallback={null}>
        <ProductModel
           key={object.id}
           modelPath={product.model3D}
           position={object.position}
           rotation={object.rotation}
           onSelect={() => onSelectObject?.(object.id)}
           objectRef={(node) => {
objectRefs.current[object.id] = node;
}}
/>
        
      </Suspense>
);
})}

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