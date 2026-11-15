import { useRef, useEffect } from 'react';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Plane, Vector2, Vector3 } from 'three';
import ProductModel from './ProductModel';

const floorPlane = new Plane(new Vector3(0, 1, 0), 0);

const arrowButtonStyle = {
width: '62px',
height: '54px',
display: 'flex',
flexDirection: 'column',
alignItems: 'center',
justifyContent: 'center',
gap: '1px',
border: '1px solid rgba(255,255,255,0.16)',
borderRadius: '13px',
background: 'linear-gradient(145deg, #414b5e, #293241)',
color: '#ffffff',
cursor: 'pointer',
boxShadow: '0 3px 8px rgba(0,0,0,0.25)',
touchAction: 'none',
};

const arrowSymbolStyle = {
fontSize: '23px',
lineHeight: '22px',
fontWeight: '700',
};

const axisLabelStyle = {
fontSize: '10px',
lineHeight: '12px',
color: '#cbd5e1',
};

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
}) {
const groupRef = useRef();
const dragRef = useRef(null);
const lastValidPosition = useRef([...object.position]);

const { camera, raycaster, gl } = useThree();

useEffect(() => {
lastValidPosition.current = [...object.position];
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

function handleArrowClick(event, dx, dz) {
event.stopPropagation();
onStep?.(dx, dz);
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
display: 'flex',
flexDirection: 'column',
alignItems: 'center',
gap: '7px',
padding: '10px',
borderRadius: '17px',
border: '1px solid rgba(255,255,255,0.12)',
background: 'rgba(24, 31, 43, 0.94)',
boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
backdropFilter: 'blur(8px)',
touchAction: 'none',
userSelect: 'none',
}}
>
<div
style={{
color: '#f1f5f9',
fontSize: '11px',
fontWeight: '600',
letterSpacing: '0.3px',
}}
>
ПЕРЕМЕЩЕНИЕ
</div>

<div
style={{
display: 'grid',
gridTemplateColumns: 'repeat(3, 62px)',
gridTemplateRows: 'repeat(3, 54px)',
gap: '5px',
}}
>
<div />

<button
style={arrowButtonStyle}
title="Движение по оси Z в отрицательную сторону"
onPointerDown={event => event.stopPropagation()}
onClick={event => handleArrowClick(event, 0, -1)}
>
<span style={arrowSymbolStyle}>↑</span>
<span style={axisLabelStyle}>Z−</span>
</button>

<div />

<button
style={arrowButtonStyle}
title="Движение по оси X в отрицательную сторону"
onPointerDown={event => event.stopPropagation()}
onClick={event => handleArrowClick(event, -1, 0)}
>
<span style={arrowSymbolStyle}>←</span>
<span style={axisLabelStyle}>X−</span>
</button>

<div
style={{
display: 'flex',
alignItems: 'center',
justifyContent: 'center',
borderRadius: '13px',
background: 'rgba(255,255,255,0.07)',
color: '#cbd5e1',
fontSize: '10px',
fontWeight: '600',
}}
>
25 см
</div>

<button
style={arrowButtonStyle}
title="Движение по оси X в положительную сторону"
onPointerDown={event => event.stopPropagation()}
onClick={event => handleArrowClick(event, 1, 0)}
>
<span style={arrowSymbolStyle}>→</span>
<span style={axisLabelStyle}>X+</span>
</button>

<div />

<button
style={arrowButtonStyle}
title="Движение по оси Z в положительную сторону"
onPointerDown={event => event.stopPropagation()}
onClick={event => handleArrowClick(event, 0, 1)}
>
<span style={arrowSymbolStyle}>↓</span>
<span style={axisLabelStyle}>Z+</span>
</button>

<div />
</div>
</div>
</Html>
)}
</group>
);
}