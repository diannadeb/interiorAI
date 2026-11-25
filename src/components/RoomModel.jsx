"use no memo";

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Raycaster, Shape, Vector3 } from 'three';

function RoomModel({ room }) {
const wallGroupRef = useRef(null);
const raycasterRef = useRef(new Raycaster());
const { camera } = useThree();

const outline = room?.geometry?.floor?.outline ?? [];
const walls = room?.geometry?.walls ?? [];
const windows = room?.geometry?.windows ?? [];

const floorGeometry = useMemo(() => {
if (outline.length < 3) return null;

const shape = new Shape();

outline.forEach(([x, z], index) => {
if (index === 0) {
shape.moveTo(x, -z);
} else {
shape.lineTo(x, -z);
}
});

shape.closePath();
return shape;
}, [outline]);

useFrame(() => {
const wallGroup = wallGroupRef.current;
if (!wallGroup) return;

const wallMeshes = wallGroup.children.filter(
child => child.isMesh
);

if (wallMeshes.length === 0) return;

const target = new Vector3(0, 1, 0);
const direction = target.clone().sub(camera.position).normalize();

const raycaster = raycasterRef.current;
raycaster.set(camera.position, direction);
raycaster.far = camera.position.distanceTo(target);

wallMeshes.forEach(wall => {
wall.visible = true;
});

const intersections = raycaster.intersectObjects(wallMeshes, false);
const hiddenWalls = new Set();

intersections.forEach(hit => {
if (hit.distance < 3.5) {
hiddenWalls.add(hit.object);
}
});

wallMeshes.forEach(wall => {
wall.visible = !hiddenWalls.has(wall);
});
});

return (
<group>
{floorGeometry && (
<mesh
rotation={[-Math.PI / 2, 0, 0]}
position={[0, 0, 0]}
receiveShadow
name="floor"
>
<shapeGeometry args={[floorGeometry]} />
<meshStandardMaterial
color={room.geometry.floor.color ?? '#b9a58c'}
roughness={0.82}
metalness={0}
/>
</mesh>
)}

<group ref={wallGroupRef}>
{walls.map(wall => {
const dx = wall.end[0] - wall.start[0];
const dz = wall.end[1] - wall.start[1];
const length = Math.sqrt(dx * dx + dz * dz);
const centerX = (wall.start[0] + wall.end[0]) / 2;
const centerZ = (wall.start[1] + wall.end[1]) / 2;
const angle = -Math.atan2(dz, dx);

return (
<mesh
key={wall.id}
position={[centerX, wall.height / 2, centerZ]}
rotation={[0, angle, 0]}
castShadow
receiveShadow
name={wall.id}
>
<boxGeometry
args={[length, wall.height, wall.thickness ?? 0.15]}
/>
<meshStandardMaterial
color={wall.color ?? '#eeeae2'}
roughness={0.9}
/>
</mesh>
);
})}
</group>

{walls.map(wall => {
const centerX = (wall.start[0] + wall.end[0]) / 2;
const centerZ = (wall.start[1] + wall.end[1]) / 2;
const angle = -Math.atan2(
wall.end[1] - wall.start[1],
wall.end[0] - wall.start[0]
);

return windows
.filter(window => window.wallId === wall.id)
.map((window, windowIndex) => (
<group
key={`${wall.id}-window-${windowIndex}`}
position={[centerX, window.centerHeight, centerZ]}
rotation={[0, angle, 0]}
>
<mesh>
<boxGeometry
args={[
window.width,
window.height,
(wall.thickness ?? 0.15) + 0.03
]}
/>
<meshStandardMaterial
color={window.color ?? '#a9c9d2'}
roughness={0.25}
metalness={0.05}
transparent
opacity={0.65}
/>
</mesh>

{[-1, 1].map(side => (
<mesh
key={`vertical-${side}`}
position={[side * (window.width / 2 + 0.04), 0, 0.04]}
>
<boxGeometry
args={[0.08, window.height + 0.12, 0.08]}
/>
<meshStandardMaterial color="#ffffff" />
</mesh>
))}

{[-1, 1].map(side => (
<mesh
key={`horizontal-${side}`}
position={[0, side * (window.height / 2 + 0.04), 0.04]}
>
<boxGeometry
args={[window.width + 0.16, 0.08, 0.08]}
/>
<meshStandardMaterial color="#ffffff" />
</mesh>
))}
</group>
));
})}
</group>
);
}

export default RoomModel;
