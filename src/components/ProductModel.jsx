import { useGLTF } from '@react-three/drei';
import { useMemo, useEffect } from 'react';
import { Box3, Vector3 } from 'three';

export default function ProductModel({
modelPath,
position = [0, 0, 0],
rotation = [0, 0, 0],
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

const dimensions = useMemo(() => {
const box = new Box3().setFromObject(clonedScene);
const size = new Vector3();
const center = new Vector3();

box.getSize(size);
box.getCenter(center);

return {
width: size.x,
height: size.y,
depth: size.z,
centerX: center.x,
centerY: center.y,
centerZ: center.z,
};
}, [clonedScene]);

useEffect(() => {
onDimensions?.(productId, dimensions);
}, [productId, dimensions, onDimensions]);

return (
<group position={position} rotation={rotation}>
<primitive
object={clonedScene}
onClick={(event) => {
event.stopPropagation();
onSelect?.();
}}
/>

{isSelected && (
<mesh
position={[
dimensions.centerX,
dimensions.centerY,
dimensions.centerZ,
]}
raycast={() => null}
>
<boxGeometry
args={[
dimensions.width + 0.06,
dimensions.height + 0.06,
dimensions.depth + 0.06,
]}
/>
<meshBasicMaterial
color="#55baff"
wireframe
transparent
opacity={0.65}
depthTest={false}
/>
</mesh>
)}
</group>
);
}
