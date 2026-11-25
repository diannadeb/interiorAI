import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { Suspense, useRef, useCallback } from 'react';
import RoomModel from './RoomModel';
import EditableProduct from './EditableProduct';
import { products } from '../data/products';

function LoadingProduct({ name }) {
return (
<Html center>
<div
style={{
display: 'flex',
alignItems: 'center',
gap: '10px',
padding: '12px 16px',
borderRadius: '12px',
background: 'rgba(24, 31, 43, 0.94)',
color: '#ffffff',
fontSize: '13px',
whiteSpace: 'nowrap',
boxShadow: '0 6px 22px rgba(0,0,0,0.25)',
}}
>
<style>
{`
@keyframes interiorSpinner {
to { transform: rotate(360deg); }
}
`}
</style>

<div
style={{
width: '17px',
height: '17px',
border: '2px solid rgba(255,255,255,0.25)',
borderTopColor: '#70c5ff',
borderRadius: '50%',
animation: 'interiorSpinner 0.8s linear infinite',
}}
/>

Загружаем {name}...
</div>
</Html>
);
}

export default function Room3D({
room,
objects = [],
selectedObjectId,
interactionMode,
onSelectObject,
onClearSelection,
onMoveObject,
onStepObject,
onRotateObject,
onRotateStep,
onDimensions,
onStartMoving,
onStartRotating,
onRemoveObject,
}) {
const controlsRef = useRef(null);

const handleDragStateChange = useCallback((value) => {
if (controlsRef.current) {
controlsRef.current.enabled = !value;
}
}, []);

const modelType = room?.model ?? 'basic-room';

return (
<Canvas
shadows
camera={{
position: [9, 7, 10],
fov: 45,
near: 0.1,
far: 100,
}}
onPointerMissed={() => {
if (
interactionMode !== 'moving' &&
interactionMode !== 'rotating'
) {
onClearSelection?.();
}
}}
>
<color attach="background" args={['#e8e4d9']} />

<ambientLight intensity={1.15} />

<directionalLight
position={[5, 9, 5]}
intensity={2.1}
castShadow
shadow-mapSize-width={2048}
shadow-mapSize-height={2048}
/>

<hemisphereLight
skyColor="#ffffff"
groundColor="#b9ad9b"
intensity={0.45}
/>

{modelType === 'basic-room' && <RoomModel room={room} />}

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
<Suspense
key={object.id}
fallback={<LoadingProduct name={product.name} />}
>
<EditableProduct
object={object}
product={product}
isSelected={object.id === selectedObjectId}
isMoving={
interactionMode === 'moving' &&
object.id === selectedObjectId
}
isRotating={
interactionMode === 'rotating' &&
object.id === selectedObjectId
}
onSelect={() => onSelectObject?.(object.id)}
onMove={onMoveObject}
onStep={(dx, dz) =>
onStepObject?.(object.id, dx, dz)
}
onRotate={onRotateObject}
onRotateStep={onRotateStep}
onDimensions={onDimensions}
onDragStateChange={handleDragStateChange}
onStartMoving={onStartMoving}
onStartRotating={onStartRotating}
onRemove={onRemoveObject}
/>
</Suspense>
);
})}

<OrbitControls
ref={controlsRef}
makeDefault
enabled
enablePan={false}
enableZoom
enableRotate
minDistance={4.5}
maxDistance={18}
minPolarAngle={0.25}
maxPolarAngle={Math.PI / 2 - 0.04}
target={[0, 1, 0]}
dampingFactor={0.08}
enableDamping
/>
</Canvas>
);
}

