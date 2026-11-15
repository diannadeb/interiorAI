import { useRef, useEffect } from 'react';
import { TransformControls } from '@react-three/drei';
import ProductModel from './ProductModel';

export default function EditableProduct({
object,
product,
isSelected,
onSelect,
onMove,
onDimensions,
}) {
const groupRef = useRef();

const lastValidPosition = useRef([...object.position]);

useEffect(() => {
lastValidPosition.current = [...object.position];
}, [object.position]);

const productGroup = (
<group
ref={groupRef}
position={object.position}
rotation={object.rotation}
>
<ProductModel
modelPath={product.model3D}
position={[0, 0, 0]}
rotation={[0, 0, 0]}
onSelect={onSelect}
onDimensions={onDimensions}
productId={object.id}
/>
</group>
);

if (!isSelected) {
return productGroup;
}

return (
<TransformControls
mode="translate"
showY={false}
onObjectChange={() => {
if (!groupRef.current) return;

const newPosition = groupRef.current.position.toArray();

const accepted = onMove?.(
object.id,
newPosition
);

if (accepted) {
lastValidPosition.current = [...newPosition];
} else {
groupRef.current.position.fromArray(
lastValidPosition.current
);

groupRef.current.updateMatrixWorld();
}
}}
>
{productGroup}
</TransformControls>
);
}
