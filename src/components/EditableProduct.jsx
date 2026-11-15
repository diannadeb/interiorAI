
import { useRef, useEffect } from 'react';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Plane, Vector2, Vector3 } from 'three';
import ProductModel from './ProductModel';

const floorPlane = new Plane(new Vector3(0, 1, 0), 0);

export default function EditableProduct({
object,
product,
isSelected,
isMoving,
onSelect,
onMove,
onStep,
onDimensions,
}) {
const groupRef = useRef();
const dragRef = useRef(null);
const lastValidPosition = useRef([...object.position]);

const { camera, raycaster, gl } = useThree();

useEffect(() => {
lastValidPosition.current = [...object.position];
}, [object.position]);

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
}

const productGroup = (
<group
ref={groupRef}
position={object.position}
rotation={object.rotation}
onPointerDown={handlePointerDown}
onPointerMove={handlePointerMove}
onPointerUp={handlePointerUp}
onPointerCancel={handlePointerUp}
onClick={(event) => {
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
/>

{isSelected && isMoving && (
<Html position={[0, 1.3, 0]} center>
<div
style={{
display: 'grid',
gridTemplateColumns: 'repeat(3, 42px)',
gridTemplateRows: 'repeat(2, 42px)',
gap: '5px',
padding: '7px',
borderRadius: '12px',
background: 'rgba(30, 30, 30, 0.88)',
touchAction: 'none',
}}
>
<div />
<button onClick={() => onStep?.(0, -1)}>↑</button>
<div />

<button onClick={() => onStep?.(-1, 0)}>←</button>
<button onClick={() => onStep?.(0, 1)}>↓</button>
<button onClick={() => onStep?.(1, 0)}>→</button>
</div>
</Html>
)}
</group>
);

return productGroup;
}
