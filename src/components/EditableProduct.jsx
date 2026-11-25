import { useRef, useEffect } from 'react';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Plane, Vector2, Vector3 } from 'three';
import ProductModel from './ProductModel';

const floorPlane = new Plane(new Vector3(0, 1, 0), 0);

const actionButtonStyle = {
border: '1px solid rgba(255,255,255,0.13)',
borderRadius: '10px',
padding: '10px 13px',
background: '#354155',
color: '#ffffff',
fontSize: '13px',
fontWeight: '600',
cursor: 'pointer',
whiteSpace: 'nowrap',
};

function MoveArrow({ position, rotation = 0, onStep, onDragStateChange }) {
function handlePointerDown(event) {
event.stopPropagation();
onDragStateChange?.(true);
}

function handlePointerUp(event) {
event.stopPropagation();
onDragStateChange?.(false);
}

function handleClick(event) {
event.stopPropagation();
onStep?.();
}

return (
<group
position={position}
rotation={[0, rotation, 0]}
onPointerDown={handlePointerDown}
onPointerUp={handlePointerUp}
onPointerCancel={handlePointerUp}
onClick={handleClick}
>
<mesh
rotation={[0, 0, -Math.PI / 2]}
position={[0.16, 0, 0]}
>
<cylinderGeometry args={[0.035, 0.035, 0.38, 12]} />
<meshStandardMaterial
color="#55b9ee"
emissive="#176b9b"
emissiveIntensity={0.35}
/>
</mesh>

<mesh
rotation={[0, 0, -Math.PI / 2]}
position={[0.39, 0, 0]}
>
<coneGeometry args={[0.12, 0.22, 4]} />
<meshStandardMaterial
color="#55b9ee"
emissive="#176b9b"
emissiveIntensity={0.35}
/>
</mesh>

<mesh position={[0.2, -0.015, 0]}>
<boxGeometry args={[0.55, 0.035, 0.13]} />
<meshBasicMaterial
transparent
opacity={0}
depthWrite={false}
/>
</mesh>
</group>
);
}

export default function EditableProduct({
object,
product,
isSelected,
isMoving,
onSelect,
onMove,
onStep,
onDimensions,
onDragStateChange,
onStartMoving,
onRemove,
}) {
const groupRef = useRef();
const dragRef = useRef(null);
const lastValidPosition = useRef([...object.position]);

const { camera, raycaster, gl } = useThree();

useEffect(() => {
lastValidPosition.current = [...object.position];

if (groupRef.current) {
groupRef.current.position.set(...object.position);
}
}, [object.position]);

useEffect(() => {
return () => {
if (dragRef.current) {
gl.domElement.style.touchAction = '';
onDragStateChange?.(false);
}
};
}, [gl, onDragStateChange]);

function getFloorPoint(event) {
const rect = gl.domElement.getBoundingClientRect();

const pointer = new Vector2(
((event.nativeEvent.clientX - rect.left) / rect.width) * 2 - 1,
-((event.nativeEvent.clientY - rect.top) / rect.height) * 2 + 1
);

raycaster.setFromCamera(pointer, camera);

return raycaster.ray.intersectPlane(
floorPlane,
new Vector3()
);
}

function handlePointerDown(event) {
if (!isMoving || !groupRef.current) return;

event.stopPropagation();

const floorPoint = getFloorPoint(event);
if (!floorPoint) return;

dragRef.current = {
pointerId: event.pointerId,
offsetX: groupRef.current.position.x - floorPoint.x,
offsetZ: groupRef.current.position.z - floorPoint.z,
target: event.target,
};

event.target.setPointerCapture?.(event.pointerId);

gl.domElement.style.touchAction = 'none';
onDragStateChange?.(true);
}

function handlePointerMove(event) {
if (
!isMoving ||
!dragRef.current ||
dragRef.current.pointerId !== event.pointerId ||
!groupRef.current
) {
return;
}

event.stopPropagation();

const floorPoint = getFloorPoint(event);
if (!floorPoint) return;

const newPosition = [
floorPoint.x + dragRef.current.offsetX,
object.position[1],
floorPoint.z + dragRef.current.offsetZ,
];

const accepted = onMove?.(object.id, newPosition);

if (accepted) {
groupRef.current.position.set(...newPosition);
lastValidPosition.current = [...newPosition];
} else {
groupRef.current.position.set(...lastValidPosition.current);
}
}

function handlePointerUp(event) {
if (!dragRef.current) return;

event.stopPropagation();

dragRef.current.target.releasePointerCapture?.(
dragRef.current.pointerId
);

dragRef.current = null;

gl.domElement.style.touchAction = '';
onDragStateChange?.(false);
}

return (
<group
ref={groupRef}
position={object.position}
rotation={object.rotation}
onPointerDown={handlePointerDown}
onPointerMove={handlePointerMove}
onPointerUp={handlePointerUp}
onPointerCancel={handlePointerUp}
onClick={event => {
event.stopPropagation();

if (!isMoving) {
onSelect?.();
}
}}
>
<ProductModel
modelPath={product.model3D}
position={[0, 0, 0]}
rotation={[0, 0, 0]}
onSelect={onSelect}
onDimensions={onDimensions}
productId={object.id}
isSelected={isSelected}
/>

{isSelected && !isMoving && (
<Html position={[0, 1.3, 0]} center>
<div
style={{
display: 'flex',
alignItems: 'center',
gap: '7px',
padding: '8px',
borderRadius: '14px',
background: 'rgba(24, 31, 43, 0.94)',
border: '1px solid rgba(255,255,255,0.13)',
boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
backdropFilter: 'blur(8px)',
touchAction: 'none',
userSelect: 'none',
}}
onPointerDown={event => event.stopPropagation()}
>
<button
style={actionButtonStyle}
onClick={event => {
event.stopPropagation();
onStartMoving?.();
}}
>
↔ Переместить
</button>

<button
style={{
...actionButtonStyle,
background: '#713b43',
}}
onClick={event => {
event.stopPropagation();
onRemove?.();
}}
>
Удалить
</button>
</div>
</Html>
)}

{isSelected && isMoving && (
<>
<MoveArrow
position={[1.15, 0.045, 0]}
onStep={() => onStep?.(1, 0)}
onDragStateChange={onDragStateChange}
/>

<MoveArrow
position={[-1.15, 0.045, 0]}
rotation={Math.PI}
onStep={() => onStep?.(-1, 0)}
onDragStateChange={onDragStateChange}
/>

<MoveArrow
position={[0, 0.045, 1.15]}
rotation={-Math.PI / 2}
onStep={() => onStep?.(0, 1)}
onDragStateChange={onDragStateChange}
/>

<MoveArrow
position={[0, 0.045, -1.15]}
rotation={Math.PI / 2}
onStep={() => onStep?.(0, -1)}
onDragStateChange={onDragStateChange}
/>
</>
)}
</group>
);
}
