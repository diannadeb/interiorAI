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

// Измеряем реальные габариты модели
const dimensions = useMemo(() => {
const box = new Box3().setFromObject(clonedScene);
const size = new Vector3();

box.getSize(size);

return {
width: size.x,
height: size.y,
depth: size.z,
};
}, [clonedScene]);

// Передаём размеры дальше в приложение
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

