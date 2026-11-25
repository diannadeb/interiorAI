import { useMemo, useRef } from 'react';
import { useFrame, useThree, useLoader } from '@react-three/fiber';
import {
Raycaster,
Shape,
Vector3,
TextureLoader,
RepeatWrapping,
SRGBColorSpace,
} from 'three';

import { ROOM_MATERIALS } from '../data/roomMaterials';


function TexturedMaterial({
config,
repeat = config.repeat,
offset = [0, 0],
}) {
const loadedTexture = useLoader(
TextureLoader,
config.texture
);

const texture = useMemo(() => {
const result = loadedTexture.clone();

result.wrapS = RepeatWrapping;
result.wrapT = RepeatWrapping;

result.repeat.set(repeat[0], repeat[1]);
result.offset.set(offset[0], offset[1]);

result.colorSpace = SRGBColorSpace;
result.needsUpdate = true;

return result;
}, [
loadedTexture,
repeat[0],
repeat[1],
offset[0],
offset[1],
]);

return (
<meshStandardMaterial
map={texture}
color="#ffffff"
roughness={config.roughness}
metalness={config.metalness}
/>
);
}



// Разбивает стену на участки вокруг оконных и дверных проёмов.
function getWallSegments(wall, openings) {
const dx = wall.end[0] - wall.start[0];
const dz = wall.end[1] - wall.start[1];

const length = Math.sqrt(dx * dx + dz * dz);

const boundaries = [0, wall.height];

const normalizedOpenings = openings.map(opening => {
const center = opening.centerOffset ?? length / 2;

const bottom = Math.max(0, opening.bottom ?? 0);
const top = Math.min(
wall.height,
bottom + opening.height
);

const start = Math.max(0, center - opening.width / 2);
const end = Math.min(length, center + opening.width / 2);

boundaries.push(bottom, top);

return { start, end, bottom, top };
});

const levels = [...new Set(boundaries)]
.filter(value => value >= 0 && value <= wall.height)
.sort((a, b) => a - b);

const segments = [];

for (let i = 0; i < levels.length - 1; i++) {
const bottom = levels[i];
const top = levels[i + 1];

if (top - bottom < 0.001) continue;

const middle = (bottom + top) / 2;

const activeOpenings = normalizedOpenings
.filter(opening =>
middle > opening.bottom &&
middle < opening.top
)
.sort((a, b) => a.start - b.start);

let cursor = 0;

for (const opening of activeOpenings) {
if (opening.start > cursor) {
segments.push({
start: cursor,
end: opening.start,
bottom,
top,
});
}

cursor = Math.max(cursor, opening.end);
}

if (cursor < length) {
segments.push({
start: cursor,
end: length,
bottom,
top,
});
}
}

return { segments, length };
}


function RoomWindow({ window, wall, length }) {
const localX =
(window.centerOffset ?? length / 2) - length / 2;

const frameWidth = 0.07;
const depth = (wall.thickness ?? 0.15) + 0.04;

return (
<group
position={[localX, window.centerHeight, 0]}
>
{/* Стекло */}
<mesh>
<boxGeometry
args={[
window.width - frameWidth * 2,
window.height - frameWidth * 2,
0.025,
]}
/>

<meshStandardMaterial
color={ROOM_MATERIALS.windowGlass.color}
roughness={0.2}
metalness={0.05}
transparent
opacity={ROOM_MATERIALS.windowGlass.opacity}
/>
</mesh>

{/* Вертикальные части рамы */}
{[-1, 1].map(side => (
<mesh
key={`vertical-${side}`}
position={[
side * (window.width / 2 - frameWidth / 2),
0,
0,
]}
>
<boxGeometry
args={[frameWidth, window.height, depth]}
/>

<meshStandardMaterial
color={ROOM_MATERIALS.windowFrame.color}
roughness={ROOM_MATERIALS.windowFrame.roughness}
/>
</mesh>
))}

{/* Горизонтальные части рамы */}
{[-1, 1].map(side => (
<mesh
key={`horizontal-${side}`}
position={[
0,
side * (window.height / 2 - frameWidth / 2),
0,
]}
>
<boxGeometry
args={[window.width, frameWidth, depth]}
/>

<meshStandardMaterial
color={ROOM_MATERIALS.windowFrame.color}
roughness={ROOM_MATERIALS.windowFrame.roughness}
/>
</mesh>
))}
</group>
);
}


function RoomDoor({ door, wall, length }) {
const localX =
(door.centerOffset ?? length / 2) - length / 2;

const frameWidth = 0.08;
const frameDepth = (wall.thickness ?? 0.15) + 0.04;

return (
<group position={[localX, 0, 0]}>

{/* Дверное полотно */}
<mesh
position={[0, door.height / 2, 0]}
castShadow
receiveShadow
>
<boxGeometry
args={[
door.width - frameWidth,
door.height - 0.04,
0.045,
]}
/>

<meshStandardMaterial
color={ROOM_MATERIALS.door.color}
roughness={ROOM_MATERIALS.door.roughness}
/>
</mesh>

{/* Боковые части коробки */}
{[-1, 1].map(side => (
<mesh
key={`door-side-${side}`}
position={[
side * (door.width / 2 - frameWidth / 2),
door.height / 2,
0,
]}
>
<boxGeometry
args={[frameWidth, door.height, frameDepth]}
/>

<meshStandardMaterial
color={ROOM_MATERIALS.doorFrame.color}
roughness={ROOM_MATERIALS.doorFrame.roughness}
/>
</mesh>
))}

{/* Верхняя часть коробки */}
<mesh
position={[0, door.height - frameWidth / 2, 0]}
>
<boxGeometry
args={[door.width, frameWidth, frameDepth]}
/>

<meshStandardMaterial
color={ROOM_MATERIALS.doorFrame.color}
roughness={ROOM_MATERIALS.doorFrame.roughness}
/>
</mesh>

{/* Дверная ручка */}
<mesh
position={[
door.width / 2 - 0.17,
1,
frameDepth / 2 + 0.025,
]}
>
<sphereGeometry args={[0.035, 12, 12]} />

<meshStandardMaterial
color="#a5a5a5"
metalness={0.75}
roughness={0.3}
/>
</mesh>

</group>
);
}


function RoomModel({ room }) {
const wallGroupRef = useRef(null);
const raycasterRef = useRef(new Raycaster());

const { camera } = useThree();

const outline = room?.geometry?.floor?.outline ?? [];
const walls = room?.geometry?.walls ?? [];
const windows = room?.geometry?.windows ?? [];
const doors = room?.geometry?.doors ?? [];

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


// Скрытие стен вместе с окнами и дверями.
useFrame(() => {
const root = wallGroupRef.current;

if (!root) return;

const wallGroups = root.children;

if (wallGroups.length === 0) return;

const target = new Vector3(0, 1, 0);

const direction = target
.clone()
.sub(camera.position)
.normalize();

const raycaster = raycasterRef.current;

raycaster.set(camera.position, direction);
raycaster.far = camera.position.distanceTo(target);

wallGroups.forEach(group => {
group.visible = true;
});

const intersections = raycaster.intersectObjects(
wallGroups,
true
);

const hiddenWalls = new Set();

intersections.forEach(hit => {
if (hit.distance >= 3.5) return;

let current = hit.object;

while (
current.parent &&
current.parent !== root
) {
current = current.parent;
}

if (current.parent === root) {
hiddenWalls.add(current);
}
});

wallGroups.forEach(group => {
group.visible = !hiddenWalls.has(group);
});
});


return (
<group>

{/* ПОЛ */}
{floorGeometry && (
<mesh
rotation={[-Math.PI / 2, 0, 0]}
position={[0, 0, 0]}
receiveShadow
name="floor"
>
<shapeGeometry args={[floorGeometry]} />

{ROOM_MATERIALS.floor.texture ? (
<TexturedMaterial
config={ROOM_MATERIALS.floor}
/>
) : (
<meshStandardMaterial
color={
ROOM_MATERIALS.floor.color ??
room.geometry.floor.color ??
'#b9a58c'
}
roughness={ROOM_MATERIALS.floor.roughness}
metalness={ROOM_MATERIALS.floor.metalness}
/>
)}
</mesh>
)}


{/* СТЕНЫ, ОКНА И ДВЕРИ */}
<group ref={wallGroupRef}>
{walls.map(wall => {
const dx = wall.end[0] - wall.start[0];
const dz = wall.end[1] - wall.start[1];

const centerX =
(wall.start[0] + wall.end[0]) / 2;

const centerZ =
(wall.start[1] + wall.end[1]) / 2;

const angle = -Math.atan2(dz, dx);

const wallWindows = windows.filter(
window => window.wallId === wall.id
);

const wallDoors = doors.filter(
door => door.wallId === wall.id
);

const openings = [
...wallWindows.map(window => ({
...window,
bottom:
window.centerHeight - window.height / 2,
})),

...wallDoors.map(door => ({
...door,
bottom: 0,
})),
];

const { segments, length } = getWallSegments(
wall,
openings
);

return (
<group
key={wall.id}
name={wall.id}
position={[centerX, 0, centerZ]}
rotation={[0, angle, 0]}
>

{/* Части стены вокруг проёмов */}
{segments.map((segment, index) => (
<mesh
key={`wall-segment-${index}`}
position={[
(segment.start + segment.end) / 2 -
length / 2,
(segment.bottom + segment.top) / 2,
0,
]}
castShadow
receiveShadow
>
<boxGeometry
args={[
segment.end - segment.start,
segment.top - segment.bottom,
wall.thickness ?? 0.15,
]}
/>

{ROOM_MATERIALS.walls.texture ? (

<TexturedMaterial
config={ROOM_MATERIALS.walls}
repeat={[
ROOM_MATERIALS.walls.repeat[0] *
(segment.end - segment.start) / length,

ROOM_MATERIALS.walls.repeat[1] *
(segment.top - segment.bottom) / wall.height,
]}
offset={[
ROOM_MATERIALS.walls.repeat[0] *
segment.start / length,

ROOM_MATERIALS.walls.repeat[1] *
segment.bottom / wall.height,
]}
/>

) : (
<meshStandardMaterial
color={
ROOM_MATERIALS.walls.color ??
wall.color ??
'#eeeae2'
}
roughness={ROOM_MATERIALS.walls.roughness}
metalness={ROOM_MATERIALS.walls.metalness}
/>
)}
</mesh>
))}


{/* ОКНА */}
{wallWindows.map((window, index) => (
<RoomWindow
key={`${wall.id}-window-${index}`}
window={window}
wall={wall}
length={length}
/>
))}


{/* ДВЕРИ */}
{wallDoors.map((door, index) => (
<RoomDoor
key={`${wall.id}-door-${index}`}
door={door}
wall={wall}
length={length}
/>
))}

</group>
);
})}
</group>

</group>
);
}

export default RoomModel;
