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

function MoveArrow({
position,
rotation = 0,
axis,
onStep,
onBeginDrag,
onDrag,
onEndDrag,
}) {
const activePointerRef = useRef(null);
const pointerStartRef = useRef(null);
const didDragRef = useRef(false);

function handlePointerDown(event) {
event.stopPropagation();

activePointerRef.current = event.pointerId;
pointerStartRef.current = {
x: event.nativeEvent.clientX,
y: event.nativeEvent.clientY,
};
didDragRef.current = false;

onBeginDrag?.(event, axis);
}

function handlePointerMove(event) {
if (activePointerRef.current !== event.pointerId) return;

event.stopPropagation();

const start = pointerStartRef.current;

if (start) {
const dx = event.nativeEvent.clientX - start.x;
const dy = event.nativeEvent.clientY - start.y;

if (Math.sqrt(dx * dx + dy * dy) > 4) {
didDragRef.current = true;
}
}

onDrag?.(event);
}

function handlePointerUp(event) {
if (activePointerRef.current !== event.pointerId) return;

event.stopPropagation();

onEndDrag?.(event);

activePointerRef.current = null;
pointerStartRef.current = null;
}

function handleClick(event) {
event.stopPropagation();

if (didDragRef.current) {
didDragRef.current = false;
return;
}

onStep?.();
}

return (
<group
position={position}
rotation={[0, rotation, 0]}
>
<mesh
position={[0.16, 0, 0]}
rotation={[0, 0, -Math.PI / 2]}
>
<cylinderGeometry args={[0.035, 0.035, 0.38, 12]} />
<meshStandardMaterial
color="#55b9ee"
emissive="#176b9b"
emissiveIntensity={0.35}
/>
</mesh>

<mesh
position={[0.39, 0, 0]}
rotation={[0, 0, -Math.PI / 2]}
>
<coneGeometry args={[0.12, 0.22, 4]} />
<meshStandardMaterial
color="#55b9ee"
emissive="#176b9b"
emissiveIntensity={0.35}
/>
</mesh>

{/* Невидимая область, за которую можно нажать или потянуть */}
<mesh
position={[0.32, 0, 0]}
onPointerDown={handlePointerDown}
onPointerMove={handlePointerMove}
onPointerUp={handlePointerUp}
onPointerCancel={handlePointerUp}
onClick={handleClick}
>
<boxGeometry args={[0.8, 0.16, 0.35]} />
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
const arrowDragRef = useRef(null);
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
if (dragRef.current || arrowDragRef.current) {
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

function beginPointerInteraction(event) {
event.target.setPointerCapture?.(event.pointerId);
gl.domElement.style.touchAction = 'none';
onDragStateChange?.(true);
}

function endPointerInteraction(target, pointerId) {
target?.releasePointerCapture?.(pointerId);
gl.domElement.style.touchAction = '';
onDragStateChange?.(false);
}

// Перетаскивание самого предмета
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

beginPointerInteraction(event);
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

const currentDrag = dragRef.current;
dragRef.current = null;

endPointerInteraction(
currentDrag.target,
currentDrag.pointerId
);
}

// Начало перетаскивания стрелки
function handleArrowPointerDown(event, axis) {
if (!isMoving || !groupRef.current) return;

const floorPoint = getFloorPoint(event);
if (!floorPoint) return;

arrowDragRef.current = {
pointerId: event.pointerId,
axis,
startPointerX: floorPoint.x,
startPointerZ: floorPoint.z,
startPosition: [...groupRef.current.position.toArray()],
target: event.target,
};

beginPointerInteraction(event);
}

// Движение предмета строго вдоль выбранной стрелки
function handleArrowPointerMove(event) {
const drag = arrowDragRef.current;

if (
!isMoving ||
!drag ||
drag.pointerId !== event.pointerId ||
!groupRef.current
) {
return;
}

const floorPoint = getFloorPoint(event);
if (!floorPoint) return;

const [axisX, axisZ] = drag.axis;

const deltaX = floorPoint.x - drag.startPointerX;
const deltaZ = floorPoint.z - drag.startPointerZ;

const distance = deltaX * axisX + deltaZ * axisZ;

const newPosition = [
drag.startPosition[0] + axisX * distance,
drag.startPosition[1],
drag.startPosition[2] + axisZ * distance,
];

const accepted = onMove?.(object.id, newPosition);

if (accepted) {
groupRef.current.position.set(...newPosition);
lastValidPosition.current = [...newPosition];
} else {
groupRef.current.position.set(...lastValidPosition.current);
}
}

function handleArrowPointerUp(event) {
const drag = arrowDragRef.current;

if (!drag || drag.pointerId !== event.pointerId) return;

arrowDragRef.current = null;

endPointerInteraction(drag.target, drag.pointerId);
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
axis={[1, 0]}
onStep={() => onStep?.(1, 0)}
onBeginDrag={handleArrowPointerDown}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>

<MoveArrow
position={[-1.15, 0.045, 0]}
rotation={Math.PI}
axis={[-1, 0]}
onStep={() => onStep?.(-1, 0)}
onBeginDrag={handleArrowPointerDown}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>

<MoveArrow
position={[0, 0.045, 1.15]}
rotation={-Math.PI / 2}
axis={[0, 1]}
onStep={() => onStep?.(0, 1)}
onBeginDrag={handleArrowPointerDown}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>

<MoveArrow
position={[0, 0.045, -1.15]}
rotation={Math.PI / 2}
axis={[0, -1]}
onStep={() => onStep?.(0, -1)}
onBeginDrag={handleArrowPointerDown}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>
</>
)}
</group>
);
}
