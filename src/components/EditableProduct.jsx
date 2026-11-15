import { useRef } from 'react';
import { TransformControls } from '@react-three/drei';
import ProductModel from './ProductModel';

export default function EditableProduct({
object,
product,
isSelected,
onSelect,
onMove,
onDraggingChanged,
}) {
const groupRef = useRef();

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
/>
</group>
);

if (!isSelected) {
return productGroup;
}

return (
<TransformControls
mode="translate"
onDraggingChanged = {onDraggingChanged}
onMouseUp={() => {
if (groupRef.current) {
onMove?.(
object.id,
groupRef.current.position.toArray()
);
}
}}
>
{productGroup}
</TransformControls>
);
}