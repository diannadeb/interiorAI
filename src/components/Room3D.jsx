import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Suspense, useState } from 'react';
import RoomModel from './RoomModel';
import EditableProduct from './EditableProduct';
import { products } from '../data/products';

export default function Room3D({
room,
objects = [],
selectedObjectId,
interactionMode,
onSelectObject,
onClearSelection,
onMoveObject,
onStepObject,
onDimensions,
onStartMoving,
onRemoveObject,
}) {
const [isDraggingObject, setIsDraggingObject] = useState(false);

const modelType = room?.model ?? 'basic-room';

return (
<Canvas
camera={{ position: [9, 7, 10], fov: 45 }}
onPointerMissed={() => {
if (interactionMode !== 'moving') {
onClearSelection?.();
}
}}
>
<color attach="background" args={['#e8e4d9']} />

<ambientLight intensity={1.8} />
<directionalLight position={[5, 8, 5]} intensity={2} />

{modelType === 'basic-room' && <RoomModel />}

{interactionMode === 'moving' && (
<gridHelper
args={[8, 32, '#777777', '#bbbbbb']}
position={[0, 0.025, 0]}
/>
)}

{objects.map(object => {
const product = products.find(
item => item.id === object.productId
);

if (!product?.model3D) return null;

return (
<Suspense key={object.id} fallback={null}>
<EditableProduct
object={object}
product={product}
isSelected={object.id === selectedObjectId}
isMoving={
interactionMode === 'moving' &&
object.id === selectedObjectId
}
onSelect={() => onSelectObject?.(object.id)}
onMove={onMoveObject}
onStep={(dx, dz) =>
onStepObject?.(object.id, dx, dz)
}
onDimensions={onDimensions}
onDragStateChange={setIsDraggingObject}
onStartMoving={onStartMoving}
onRemove={onRemoveObject}
/>
</Suspense>
);
})}

<OrbitControls
makeDefault
enabled={!isDraggingObject}
enablePan={true}
enableZoom={true}
minDistance={5}
maxDistance={18}
target={[0, 1, 0]}
/>
</Canvas>
);
}
