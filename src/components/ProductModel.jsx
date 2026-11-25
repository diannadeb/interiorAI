import { useGLTF } from '@react-three/drei';
import { useMemo, useEffect } from 'react';
import {
Box3,
EdgesGeometry,
Vector3,
BoxGeometry,
} from 'three';

export default function ProductModel({
modelPath,
position = [0, 0, 0],
rotation = [0, 0, 0],
modelScale = 1,
onSelect,
onDimensions,
productId,
isSelected = false,
}) {
const { scene } = useGLTF(modelPath);

const clonedScene = useMemo(
() => scene.clone(true),
[scene]
);

const safeScale =
Number.isFinite(modelScale) && modelScale > 0
? modelScale
: 1;

const dimensions = useMemo(() => {
const box = new Box3().setFromObject(clonedScene);
const size = new Vector3();
const center = new Vector3();

box.getSize(size);
box.getCenter(center);

return {
width: size.x * safeScale,
height: size.y * safeScale,
depth: size.z * safeScale,
centerX: center.x * safeScale,
centerY: center.y * safeScale,
centerZ: center.z * safeScale,
};
}, [clonedScene, safeScale]);

const outlineGeometry = useMemo(() => {
const geometry = new BoxGeometry(
dimensions.width + 0.06,
dimensions.height + 0.06,
dimensions.depth + 0.06
);

return new EdgesGeometry(geometry, 25);
}, [dimensions]);

useEffect(() => {
onDimensions?.(productId, dimensions);
}, [productId, dimensions, onDimensions]);

return (
<group position={position} rotation={rotation}>
<group scale={safeScale}>
<primitive
object={clonedScene}
onClick={event => {
event.stopPropagation();
onSelect?.();
}}
/>
</group>

{isSelected && (
<lineSegments
geometry={outlineGeometry}
position={[
dimensions.centerX,
dimensions.centerY,
dimensions.centerZ,
]}
raycast={() => null}
>
<lineBasicMaterial
color="#72c8ff"
transparent
opacity={0.85}
depthTest={false}
/>
</lineSegments>
)}
</group>
);
}

