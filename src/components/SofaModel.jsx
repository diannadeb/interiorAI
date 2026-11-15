import { useGLTF } from '@react-three/drei';

export default function SofaModel() {
const { scene } = useGLTF('/models/sofa.glb');

return (
<primitive
object={scene}
position={[0, 0, 0]}
/>
);
}

