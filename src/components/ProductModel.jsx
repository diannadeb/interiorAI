import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';

export default function ProductModel({
modelPath,
position = [0, 0, 0],
rotation = [0, 0, 0],
onSelect, 
}) {
const { scene } = useGLTF(modelPath);

// Создаём отдельную копию модели для каждого предмета
const clonedScene = useMemo(
() => scene.clone(true),
[scene]
);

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

