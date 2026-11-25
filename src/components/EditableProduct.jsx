import { useRef, useEffect, useState, useCallback } from 'react';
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

const DIMENSION_KEYS = [
'width',
'height',
'depth',
'centerX',
'centerY',
'centerZ',
];

function MoveArrow({
position,
rotation = 0,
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

onBeginDrag?.(event);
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

const [modelDimensions, setModelDimensions] = useState(null);

const { camera, raycaster, gl } = useThree();

// Получаем реальные габариты модели и передаём их в App.jsx
const handleDimensions = useCallback((productId, dimensions) => {
setModelDimensions(previous => {
if (
previous &&
DIMENSION_KEYS.every(
key => previous[key] === dimensions[key]
)
) {
return previous;
}

return dimensions;
});

onDimensions?.(productId, dimensions);
}, [onDimensions]);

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

// Переводим локальное направление стрелки в мировые координаты
function getWorldAxis(localAxis) {
const angle = object.rotation?.[1] ?? 0;
const cos = Math.cos(angle);
const sin = Math.sin(angle);

return [
localAxis[0] * cos + localAxis[1] * sin,
-localAxis[0] * sin + localAxis[1] * cos,
];
}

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

// Двигаем предмет строго по мировой оси стрелки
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

// Расстояние до краёв модели определяется её настоящими габаритами
const arrowGap = 0.2;
const arrowY = 0.045;

const centerX = modelDimensions?.centerX ?? 0;
const centerZ = modelDimensions?.centerZ ?? 0;
const halfWidth = (modelDimensions?.width ?? 1.9) / 2;
const halfDepth = (modelDimensions?.depth ?? 1.9) / 2;

const rightAxis = getWorldAxis([1, 0]);
const leftAxis = getWorldAxis([-1, 0]);
const forwardAxis = getWorldAxis([0, 1]);
const backwardAxis = getWorldAxis([0, -1]);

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
onDimensions={handleDimensions}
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
position={[
centerX + halfWidth + arrowGap,
arrowY,
centerZ,
]}
onStep={() => onStep?.(...rightAxis)}
onBeginDrag={event =>
handleArrowPointerDown(event, rightAxis)
}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>

<MoveArrow
position={[
centerX - halfWidth - arrowGap,
arrowY,
centerZ,
]}
rotation={Math.PI}
onStep={() => onStep?.(...leftAxis)}
onBeginDrag={event =>
handleArrowPointerDown(event, leftAxis)
}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>

<MoveArrow
position={[
centerX,
arrowY,
centerZ + halfDepth + arrowGap,
]}
rotation={-Math.PI / 2}
onStep={() => onStep?.(...forwardAxis)}
onBeginDrag={event =>
handleArrowPointerDown(event, forwardAxis)
}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>

<MoveArrow
position={[
centerX,
arrowY,
centerZ - halfDepth - arrowGap,
]}
rotation={Math.PI / 2}
onStep={() => onStep?.(...backwardAxis)}
onBeginDrag={event =>
handleArrowPointerDown(event, backwardAxis)
}
onDrag={handleArrowPointerMove}
onEndDrag={handleArrowPointerUp}
/>
</>
)}
</group>
);
}

