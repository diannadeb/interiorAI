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

const ROTATION_SPEED = 1.4;
const HOLD_DELAY = 200;
const ROTATION_STEP = Math.PI / 12;

function RotationButton({
direction,
objectId,
objectRotation,
onRotate,
onRotateStep,
onDragStateChange,
}) {
const pointerRef = useRef(null);
const animationRef = useRef(null);
const rotationRef = useRef([...objectRotation]);
const callbacksRef = useRef({});
const activeRef = useRef(false);

callbacksRef.current = {
onRotate,
onRotateStep,
onDragStateChange,
};

useEffect(() => {
if (!activeRef.current) {
rotationRef.current = [...objectRotation];
}
}, [objectRotation]);

const stopAnimation = useCallback(() => {
if (animationRef.current !== null) {
cancelAnimationFrame(animationRef.current);
animationRef.current = null;
}
}, []);

const finishInteraction = useCallback((cancelled = false) => {
const pointer = pointerRef.current;

if (!pointer) return;

stopAnimation();

pointerRef.current = null;
activeRef.current = false;

if (
!cancelled &&
!pointer.startedContinuous
) {
callbacksRef.current.onRotateStep?.(
direction * ROTATION_STEP
);
}

pointer.target?.releasePointerCapture?.(
pointer.pointerId
);

callbacksRef.current.onDragStateChange?.(false);
}, [direction, stopAnimation]);

useEffect(() => {
return () => {
stopAnimation();

if (activeRef.current) {
callbacksRef.current.onDragStateChange?.(false);
}
};
}, [stopAnimation]);

function handlePointerDown(event) {
event.preventDefault();
event.stopPropagation();

if (pointerRef.current) return;

const target = event.currentTarget;

target.setPointerCapture?.(event.pointerId);

activeRef.current = true;

pointerRef.current = {
pointerId: event.pointerId,
target,
startedAt: performance.now(),
lastFrame: null,
startedContinuous: false,
blocked: false,
};

callbacksRef.current.onDragStateChange?.(true);

function animate(timestamp) {
const pointer = pointerRef.current;

if (!pointer || pointer.blocked) return;

const elapsed = timestamp - pointer.startedAt;

if (elapsed >= HOLD_DELAY) {
if (!pointer.startedContinuous) {
pointer.startedContinuous = true;
pointer.lastFrame = timestamp;
} else {
const deltaTime = Math.min(
(timestamp - pointer.lastFrame) / 1000,
0.05
);

pointer.lastFrame = timestamp;

const nextRotation = [
rotationRef.current[0],
rotationRef.current[1] +
direction * ROTATION_SPEED * deltaTime,
rotationRef.current[2],
];

const accepted =
callbacksRef.current.onRotate?.(
objectId,
nextRotation
);

if (accepted) {
rotationRef.current = [...nextRotation];
} else {
pointer.blocked = true;
return;
}
}
}

animationRef.current = requestAnimationFrame(animate);
}

animationRef.current = requestAnimationFrame(animate);
}

function handlePointerUp(event) {
if (
!pointerRef.current ||
pointerRef.current.pointerId !== event.pointerId
) {
return;
}

event.preventDefault();
event.stopPropagation();

finishInteraction(false);
}

function handlePointerCancel(event) {
if (
!pointerRef.current ||
pointerRef.current.pointerId !== event.pointerId
) {
return;
}

event.stopPropagation();
finishInteraction(true);
}

return (
<button
type="button"
aria-label={
direction < 0
? 'Вращать влево'
: 'Вращать вправо'
}
onPointerDown={handlePointerDown}
onPointerUp={handlePointerUp}
onPointerCancel={handlePointerCancel}
onContextMenu={event => event.preventDefault()}
style={{
width: '48px',
height: '48px',
border: '1px solid rgba(255,255,255,0.15)',
borderRadius: '13px',
background: '#315b78',
color: '#ffffff',
fontSize: '29px',
lineHeight: 1,
cursor: 'pointer',
touchAction: 'none',
userSelect: 'none',
WebkitUserSelect: 'none',
WebkitTapHighlightColor: 'transparent',
}}
>
{direction < 0 ? '↶' : '↷'}
</button>
);
}

export default function EditableProduct({
object,
product,
isSelected,
isMoving,
isRotating,
onSelect,
onMove,
onStep,
onRotate,
onRotateStep,
onDimensions,
onDragStateChange,
onStartMoving,
onStartRotating,
onRemove,
}) {
const groupRef = useRef();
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
lastValidRotation.current = [
...(object.rotation ?? [0, 0, 0]),
];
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
return getPlanePoint(event, 0);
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

function handleArrowPointerDown(event, axis) {
if (!isMoving || !groupRef.current) return;

event.stopPropagation();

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

event.stopPropagation();
arrowDragRef.current = null;

endPointerInteraction(drag.target, drag.pointerId);
}

function handleRotationPointerDown(event) {
if (!isRotating || !groupRef.current) return;

event.stopPropagation();

const point = getPlanePoint(event, object.position[1]);
if (!point) return;

const dx = point.x - object.position[0];
const dz = point.z - object.position[2];

rotationDragRef.current = {
pointerId: event.pointerId,
startPointerAngle: Math.atan2(dz, dx),
startRotation: object.rotation?.[1] ?? 0,
target: event.target,
};

beginPointerInteraction(event);
}

function handleRotationPointerMove(event) {
const drag = rotationDragRef.current;

if (
!isRotating ||
!drag ||
drag.pointerId !== event.pointerId
) {
return;
}

event.stopPropagation();

const point = getPlanePoint(event, object.position[1]);
if (!point) return;

const dx = point.x - object.position[0];
const dz = point.z - object.position[2];

const currentPointerAngle = Math.atan2(dz, dx);

let delta = currentPointerAngle - drag.startPointerAngle;

if (delta > Math.PI) delta -= Math.PI * 2;
if (delta < -Math.PI) delta += Math.PI * 2;

const newRotation = [
object.rotation?.[0] ?? 0,
drag.startRotation + delta,
object.rotation?.[2] ?? 0,
];

const accepted = onRotate?.(object.id, newRotation);

if (accepted) {
lastValidRotation.current = [...newRotation];
}
}

function handleRotationPointerUp(event) {
const drag = rotationDragRef.current;

if (!drag || drag.pointerId !== event.pointerId) return;

event.stopPropagation();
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

if (!isMoving && !isRotating) {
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

{isSelected && !isMoving && !isRotating && (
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
background: '#315b78',
}}
onClick={event => {
event.stopPropagation();
onStartRotating?.();
}}
>
↻ Повернуть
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

{isSelected && isRotating && (
<>
<mesh
position={[0, 0.06, 0]}
rotation={[-Math.PI / 2, 0, 0]}
onPointerDown={handleRotationPointerDown}
onPointerMove={handleRotationPointerMove}
onPointerUp={handleRotationPointerUp}
onPointerCancel={handleRotationPointerUp}
>
<torusGeometry
args={[
Math.max(halfWidth, halfDepth) + 0.55,
0.025,
8,
96,
]}
/>
<meshBasicMaterial
color="#55b9ee"
transparent
opacity={0.9}
/>
</mesh>

<Html position={[0, 1.3, 0]} center>
<div
style={{
display: 'flex',
alignItems: 'center',
gap: '9px',
padding: '9px',
borderRadius: '14px',
background: 'rgba(24, 31, 43, 0.94)',
border: '1px solid rgba(255,255,255,0.13)',
boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
touchAction: 'none',
userSelect: 'none',
}}
onPointerDown={event => event.stopPropagation()}
>
<RotationButton
direction={-1}
objectId={object.id}
objectRotation={object.rotation ?? [0, 0, 0]}
onRotate={onRotate}
onRotateStep={onRotateStep}
onDragStateChange={onDragStateChange}
/>

<RotationButton
direction={1}
objectId={object.id}
objectRotation={object.rotation ?? [0, 0, 0]}
onRotate={onRotate}
onRotateStep={onRotateStep}
onDragStateChange={onDragStateChange}
/>
</div>
</Html>
</>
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
