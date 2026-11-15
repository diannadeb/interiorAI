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
}) {
const { scene } = useGLTF(modelPath);

// Создаём отдельную копию модели для каждого предмета
const clonedScene = useMemo(
() => scene.clone(true),
[scene]
);

// Измеряем размеры и положение центра модели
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

// Передаём измерения в приложение
useEffect(() => {
onDimensions?.(productId, dimensions);
}, [productId, dimensions, onDimensions]);

return (
<primitive
object={clonedScene}
position={position}
rotation={rotation}
onClick={(event) => {
event.stopPropagation();
onSelect?.();
}}
/>
);
}
