import { useRef, useEffect, useState, useCallback } from 'react';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Plane, Vector2, Vector3 } from 'three';
import ProductModel from './ProductModel';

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

const ROTATION_STEP = Math.PI / 12;
const ROTATION_DRAG_THRESHOLD = 4;

// Положения двух стрелок на круге.
// Первая отвечает за +15°, вторая — за -15°.
const ROTATION_ARROWS = [
{ angle: 0.15, direction: 1 },
{ angle: 1.25, direction: -1 },
];

function normalizeAngle(angle) {
while (angle > Math.PI) angle -= Math.PI * 2;
while (angle < -Math.PI) angle += Math.PI * 2;
return angle;
}

function angularDistance(a, b) {
return Math.abs(normalizeAngle(a - b));
}

export default function EditableProduct({
object,
product,
canRotate = true,
isSelected,
isMoving,
onSelect,
onMove,
onStep,
registerObjectRef,
onRotate,
onDimensions,
onDragStateChange,
onStartMoving,
onRemove,
}) {
const groupRef = useRef();
const setGroupRef = useCallback(node => {
groupRef.current = node;
registerObjectRef?.(object.id, node);
}, [object.id, registerObjectRef]);
const dragRef = useRef(null);
const arrowDragRef = useRef(null);
const rotationDragRef = useRef(null);

const lastValidPosition = useRef([...object.position]);
const lastValidRotation = useRef([
...(object.rotation ?? [0, 0, 0]),
]);

const [modelDimensions, setModelDimensions] = useState(null);

const { camera, raycaster, gl } = useThree();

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
const rotation = [...(object.rotation ?? [0, 0, 0])];

lastValidRotation.current = rotation;

if (groupRef.current) {
groupRef.current.rotation.set(...rotation);
}
}, [object.rotation]);

useEffect(() => {
return () => {
if (
dragRef.current ||
arrowDragRef.current ||
rotationDragRef.current
) {
gl.domElement.style.touchAction = '';
onDragStateChange?.(false);
}
};
}, [gl, onDragStateChange]);

function getWorldAxis(localAxis) {
const angle = object.rotation?.[1] ?? 0;
const cos = Math.cos(angle);
const sin = Math.sin(angle);

return [
localAxis[0] * cos + localAxis[1] * sin,
-localAxis[0] * sin + localAxis[1] * cos,
];
}

function getPlanePoint(event, height = 0) {
const rect = gl.domElement.getBoundingClientRect();

const pointer = new Vector2(
((event.nativeEvent.clientX - rect.left) / rect.width) * 2 - 1,
-((event.nativeEvent.clientY - rect.top) / rect.height) * 2 + 1
);

raycaster.setFromCamera(pointer, camera);

const plane = new Plane(
new Vector3(0, 1, 0),
-height
);

return raycaster.ray.intersectPlane(
plane,
new Vector3()
);
}

function getFloorPoint(event) {
const surfaceHeight =
object.supportSurface === 'furniture'
? object.position[1] +
(modelDimensions?.centerY ?? 0) -
(modelDimensions?.height ?? 0) / 2
: 0;

return getPlanePoint(event, surfaceHeight);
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

// Перемещение самого предмета.

function handlePointerDown(event) {
if (!isMoving || !groupRef.current) return;

event.stopPropagation();

const floorPoint = getFloorPoint(event);
if (!floorPoint) return;

const planeHeight =
object.supportSurface === 'furniture'
? object.position[1] +
(modelDimensions?.centerY ?? 0) -
(modelDimensions?.height ?? 0) / 2
: 0;

dragRef.current = {
pointerId: event.pointerId,
offsetX: groupRef.current.position.x - floorPoint.x,
offsetZ: groupRef.current.position.z - floorPoint.z,
planeHeight,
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

const floorPoint = getPlanePoint(
event,
dragRef.current.planeHeight
);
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
if (
!dragRef.current ||
dragRef.current.pointerId !== event.pointerId
) {
return;
}

event.stopPropagation();

const currentDrag = dragRef.current;
dragRef.current = null;

endPointerInteraction(
currentDrag.target,
currentDrag.pointerId
);
}

// Перемещение с помощью четырёх стрелок.

function handleArrowPointerDown(event, axis) {
if (!isMoving || !groupRef.current) return;

event.stopPropagation();

const floorPoint = getFloorPoint(event);
if (!floorPoint) return;
const planeHeight =
object.supportSurface === 'furniture'
? object.position[1] +
(modelDimensions?.centerY ?? 0) -
(modelDimensions?.height ?? 0) / 2
: 0;

arrowDragRef.current = {
pointerId: event.pointerId,
axis,
planeHeight,
startPointerX: floorPoint.x,
startPointerZ: floorPoint.z,
startPosition: [...groupRef.current.position.toArray()],
target: event.target,
};

beginPointerInteraction(event);
}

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

event.stopPropagation();

const floorPoint = getPlanePoint(
event,
drag.planeHeight
);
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

event.stopPropagation();
arrowDragRef.current = null;

endPointerInteraction(drag.target, drag.pointerId);
}

// Круговое управление вращением.

function getRotationPointerAngle(event) {
const point = getPlanePoint(
event,
object.position[1] + 0.06
);

if (!point) return null;

const dx = point.x - object.position[0];
const dz = point.z - object.position[2];

return Math.atan2(dz, dx);
}

function handleRotationPointerDown(event) {
if (!isMoving || !canRotate || !groupRef.current) return;

event.stopPropagation();

const angle = getRotationPointerAngle(event);
if (angle === null) return;

rotationDragRef.current = {
pointerId: event.pointerId,
lastPointerAngle: angle,
currentRotation: [
...(object.rotation ?? [0, 0, 0]),
],
startClientX: event.nativeEvent.clientX,
startClientY: event.nativeEvent.clientY,
dragged: false,
target: event.target,
};

beginPointerInteraction(event);
}

function handleRotationPointerMove(event) {
const drag = rotationDragRef.current;

if (
!isMoving ||
!drag ||
drag.pointerId !== event.pointerId ||
!groupRef.current
) {
return;
}

event.stopPropagation();

const dx = event.nativeEvent.clientX - drag.startClientX;
const dy = event.nativeEvent.clientY - drag.startClientY;

const screenDistance = Math.sqrt(dx * dx + dy * dy);

if (
!drag.dragged &&
screenDistance <= ROTATION_DRAG_THRESHOLD
) {
return;
}

drag.dragged = true;

const currentAngle = getRotationPointerAngle(event);
if (currentAngle === null) return;

const delta = normalizeAngle(
currentAngle - drag.lastPointerAngle
);

drag.lastPointerAngle = currentAngle;

if (Math.abs(delta) < 0.0001) return;

// В системе координат Three.js положительный поворот
// вокруг Y соответствует уменьшению угла в плоскости XZ.
const newRotation = [
drag.currentRotation[0],
drag.currentRotation[1] - delta,
drag.currentRotation[2],
];

const accepted = onRotate?.(object.id, newRotation);

if (accepted) {
drag.currentRotation = [...newRotation];
lastValidRotation.current = [...newRotation];

groupRef.current.rotation.set(...newRotation);
}
}

function handleRotationPointerUp(event, cancelled = false) {
const drag = rotationDragRef.current;

if (!drag || drag.pointerId !== event.pointerId) return;

event.stopPropagation();

// Если это было короткое нажатие, выбираем ближайшую
// из двух стрелок и поворачиваем ровно на 15 градусов.
if (!cancelled && !drag.dragged) {
const pointerAngle = getRotationPointerAngle(event);

if (pointerAngle !== null) {
const nearestArrow = ROTATION_ARROWS.reduce(
(nearest, arrow) => {
const distance = angularDistance(
pointerAngle,
arrow.angle
);

return distance < nearest.distance
? { ...arrow, distance }
: nearest;
},
{
...ROTATION_ARROWS[0],
distance: Infinity,
}
);

const newRotation = [
drag.currentRotation[0],
drag.currentRotation[1] +
nearestArrow.direction * ROTATION_STEP,
drag.currentRotation[2],
];

const accepted = onRotate?.(object.id, newRotation);

if (accepted) {
lastValidRotation.current = [...newRotation];

if (groupRef.current) {
groupRef.current.rotation.set(...newRotation);
}
}
}
}

rotationDragRef.current = null;

endPointerInteraction(drag.target, drag.pointerId);
}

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

const rotationRadius =
Math.max(halfWidth, halfDepth) + 0.55;

return (
<group
ref={setGroupRef}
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
modelScale={product.modelScale ?? 1}
onSelect={onSelect}
onDimensions={handleDimensions}
productId={object.id}
isSelected={isSelected}
/>

{/* Кнопки выбранного предмета */}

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

{/* Круговое управление вращением */}

{isSelected && isMoving && canRotate && (
<group>
{/* Видимая круговая траектория */}

<mesh
position={[0, 0.06, 0]}
rotation={[-Math.PI / 2, 0, 0]}
raycast={() => null}
>
<torusGeometry
args={[rotationRadius, 0.025, 8, 96]}
/>
<meshBasicMaterial
color="#55b9ee"
transparent
opacity={0.95}
/>
</mesh>

{/* Широкая зона для нажатия и перетаскивания */}

<mesh
position={[0, 0.06, 0]}
rotation={[-Math.PI / 2, 0, 0]}
onPointerDown={handleRotationPointerDown}
onPointerMove={handleRotationPointerMove}
onPointerUp={event =>
handleRotationPointerUp(event, false)
}
onPointerCancel={event =>
handleRotationPointerUp(event, true)
}
>
<torusGeometry
args={[rotationRadius, 0.16, 8, 96]}
/>
<meshBasicMaterial
transparent
opacity={0}
depthWrite={false}
/>
</mesh>

{/* Две стрелки вращения */}

{ROTATION_ARROWS.map((arrow, index) => {
const angle = arrow.angle;

// Стрелки показывают направление вращения предмета.
const arrowRotation =
arrow.direction === 1
? Math.PI / 2 - angle
: angle + Math.PI / 2;

return (
<RotationArrow
key={index}
position={[
Math.cos(angle) * rotationRadius,
0.075,
Math.sin(angle) * rotationRadius,
]}
rotation={arrowRotation}
/>
);
})}
</group>
)}

{/* Четыре существующие стрелки перемещения */}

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

// Стрелка вращения.
// Её геометрия направлена вдоль локальной оси +X.

function RotationArrow({ position, rotation }) {
return (
<group
position={position}
rotation={[0, rotation, 0]}
>
<mesh
position={[0.16, 0, 0]}
rotation={[0, 0, -Math.PI / 2]}
raycast={() => null}
>
<cylinderGeometry args={[0.035, 0.035, 0.38, 12]} />
<meshStandardMaterial
color="#8bdcff"
emissive="#176b9b"
emissiveIntensity={0.35}
/>
</mesh>

<mesh
position={[0.39, 0, 0]}
rotation={[0, 0, -Math.PI / 2]}
raycast={() => null}
>
<coneGeometry args={[0.12, 0.22, 4]} />
<meshStandardMaterial
color="#8bdcff"
emissive="#176b9b"
emissiveIntensity={0.35}
/>
</mesh>
</group>
);
}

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
