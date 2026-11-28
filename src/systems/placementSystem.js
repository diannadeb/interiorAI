const EPSILON = 0.000001;

export function canPlaceOnSurface(product, surfaceType) {
const allowedSurfaces = product.placement?.allowedSurfaces ?? [];
return allowedSurfaces.includes(surfaceType);
}

export function canMoveVertically(product) {
return product.placement?.allowVerticalMovement ?? false;
}

export function canRotate(product) {
return product.placement?.canRotate ?? false;
}

export function getPlacementRules(product) {
return {
allowedSurfaces: product.placement?.allowedSurfaces ?? [],
canMoveVertically: canMoveVertically(product),
canRotate: canRotate(product),
};
}

export function getObjectDimensions(product, actualDimensions) {
return (
actualDimensions ??
product.placement?.estimatedDimensions ??
null
);
}

export function getRoomBounds(room) {
const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3) return null;

const x = outline.map(point => point[0]);
const z = outline.map(point => point[1]);

return {
minX: Math.min(...x),
maxX: Math.max(...x),
minZ: Math.min(...z),
maxZ: Math.max(...z),
};
}

function isPointOnSegment(point, start, end) {
const [x, z] = point;
const [x1, z1] = start;
const [x2, z2] = end;

const cross =
(x - x1) * (z2 - z1) -
(z - z1) * (x2 - x1);

if (Math.abs(cross) > EPSILON) return false;

return (
x >= Math.min(x1, x2) - EPSILON &&
x <= Math.max(x1, x2) + EPSILON &&
z >= Math.min(z1, z2) - EPSILON &&
z <= Math.max(z1, z2) + EPSILON
);
}

export function isPointInsideRoom(room, point) {
const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3) return false;

let inside = false;

for (
let i = 0, j = outline.length - 1;
i < outline.length;
j = i++
) {
const current = outline[i];
const previous = outline[j];

if (isPointOnSegment(point, previous, current)) return true;

const [x, z] = point;
const [xi, zi] = current;
const [xj, zj] = previous;

const intersects =
(zi > z) !== (zj > z) &&
x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;

if (intersects) inside = !inside;
}

return inside;
}

function orientation(a, b, c) {
return (
(b[0] - a[0]) * (c[1] - a[1]) -
(b[1] - a[1]) * (c[0] - a[0])
);
}

function segmentsIntersect(a, b, c, d) {
const o1 = orientation(a, b, c);
const o2 = orientation(a, b, d);
const o3 = orientation(c, d, a);
const o4 = orientation(c, d, b);

return (
((o1 > EPSILON && o2 < -EPSILON) ||
(o1 < -EPSILON && o2 > EPSILON)) &&
((o3 > EPSILON && o4 < -EPSILON) ||
(o3 < -EPSILON && o4 > EPSILON))
);
}

function getFootprint(position, dimensions, rotation = [0, 0, 0]) {
const angle = rotation[1] ?? 0;
const cos = Math.cos(angle);
const sin = Math.sin(angle);

const centerX = dimensions.centerX ?? 0;
const centerZ = dimensions.centerZ ?? 0;

const worldCenterX =
position[0] + centerX * cos + centerZ * sin;

const worldCenterZ =
position[2] - centerX * sin + centerZ * cos;

const halfWidth = dimensions.width / 2;
const halfDepth = dimensions.depth / 2;

const corners = [
[-halfWidth, -halfDepth],
[halfWidth, -halfDepth],
[halfWidth, halfDepth],
[-halfWidth, halfDepth],
].map(([x, z]) => [
worldCenterX + x * cos + z * sin,
worldCenterZ - x * sin + z * cos,
]);

return {
center: [worldCenterX, worldCenterZ],
halfWidth,
halfDepth,
cos,
sin,
corners,
axes: [
[cos, -sin],
[sin, cos],
],
};
}

export function canFitObjectOnFloor(
room,
position,
dimensions,
rotation = [0, 0, 0]
) {
const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3 || !dimensions || !position) {
return false;
}

if (
!Number.isFinite(dimensions.width) ||
!Number.isFinite(dimensions.depth) ||
dimensions.width <= 0 ||
dimensions.depth <= 0
) {
return false;
}

const footprint = getFootprint(position, dimensions, rotation);
const { corners, center, halfWidth, halfDepth, cos, sin } = footprint;

if (!corners.every(corner => isPointInsideRoom(room, corner))) {
return false;
}

for (let i = 0; i < corners.length; i++) {
const next = (i + 1) % corners.length;

for (let j = 0; j < outline.length; j++) {
const nextWall = (j + 1) % outline.length;

if (
segmentsIntersect(
corners[i],
corners[next],
outline[j],
outline[nextWall]
)
) {
return false;
}
}
}

for (const roomPoint of outline) {
const dx = roomPoint[0] - center[0];
const dz = roomPoint[1] - center[1];

const localX = dx * cos - dz * sin;
const localZ = dx * sin + dz * cos;

if (
Math.abs(localX) < halfWidth - EPSILON &&
Math.abs(localZ) < halfDepth - EPSILON
) {
return false;
}
}

return true;
}

function projectionsOverlap(a, b, axis) {
const project = corners =>
corners.map(point => point[0] * axis[0] + point[1] * axis[1]);

const aProjection = project(a.corners);
const bProjection = project(b.corners);

const aMin = Math.min(...aProjection);
const aMax = Math.max(...aProjection);
const bMin = Math.min(...bProjection);
const bMax = Math.max(...bProjection);

return aMax > bMin + EPSILON && bMax > aMin + EPSILON;
}

export function objectsCollide(
positionA,
dimensionsA,
rotationA,
positionB,
dimensionsB,
rotationB
) {
if (!dimensionsA || !dimensionsB) return false;

const a = getFootprint(positionA, dimensionsA, rotationA);
const b = getFootprint(positionB, dimensionsB, rotationB);

const bottomA =
positionA[1] +
(dimensionsA.centerY ?? 0) -
dimensionsA.height / 2;

const topA = bottomA + dimensionsA.height;

const bottomB =
positionB[1] +
(dimensionsB.centerY ?? 0) -
dimensionsB.height / 2;

const topB = bottomB + dimensionsB.height;

const verticalOverlap =
topA > bottomB + EPSILON &&
topB > bottomA + EPSILON;

if (!verticalOverlap) return false;

const axes = [...a.axes, ...b.axes];

return axes.every(axis => projectionsOverlap(a, b, axis));
}

// Перевод локальных координат столешницы в мировые.
function localToWorldXZ(localX, localZ, tableObject) {
const angle = tableObject.rotation?.[1] ?? 0;
const cos = Math.cos(angle);
const sin = Math.sin(angle);

return [
tableObject.position[0] + localX * cos + localZ * sin,
tableObject.position[2] - localX * sin + localZ * cos,
];
}

// Проверка, что весь предмет находится внутри столешницы.
export function canFitObjectOnFurnitureSurface(
position,
dimensions,
rotation,
tableObject,
tableDimensions,
surface
) {
if (!dimensions || !tableDimensions || !surface) return false;

const footprint = getFootprint(position, dimensions, rotation);

const surfaceCenter = surface.center ?? [0, 0, 0];
const tableAngle = tableObject.rotation?.[1] ?? 0;
const cos = Math.cos(tableAngle);
const sin = Math.sin(tableAngle);

return footprint.corners.every(corner => {
const dx = corner[0] - tableObject.position[0];
const dz = corner[1] - tableObject.position[2];

const localX =
dx * cos - dz * sin - surfaceCenter[0];

const localZ =
dx * sin + dz * cos - surfaceCenter[2];

return (
Math.abs(localX) <= surface.width / 2 + EPSILON &&
Math.abs(localZ) <= surface.depth / 2 + EPSILON
);
});
}

// Поиск свободного места на мебели.
export function findFurniturePlacement(
product,
dimensions,
objects,
objectDimensions,
productCatalog
) {
if (!dimensions) return null;

const furnitureCandidates = objects
.map(tableObject => {
const tableProduct = productCatalog.find(
item => item.id === tableObject.productId
);

const tableDimensions = objectDimensions[tableObject.id];

if (
!tableProduct?.surfaces ||
!tableDimensions
) {
return null;
}

return {
tableObject,
tableProduct,
tableDimensions,
};
})
.filter(Boolean)
.sort((a, b) => {
const distanceA =
a.tableObject.position[0] ** 2 +
a.tableObject.position[2] ** 2;

const distanceB =
b.tableObject.position[0] ** 2 +
b.tableObject.position[2] ** 2;

return distanceA - distanceB;
});

for (const candidate of furnitureCandidates) {
const {
tableObject,
tableProduct,
tableDimensions,
} = candidate;

for (const surface of tableProduct.surfaces) {
if (surface.type !== 'horizontal') continue;

if (!surface.accepts?.includes(product.category)) continue;

const maxX = surface.width / 2 - dimensions.width / 2;
const maxZ = surface.depth / 2 - dimensions.depth / 2;

if (maxX < 0 || maxZ < 0) continue;

const offsets = [[0, 0]];

for (let x = -maxX; x <= maxX + EPSILON; x += 0.25) {
for (let z = -maxZ; z <= maxZ + EPSILON; z += 0.25) {
if (Math.abs(x) < EPSILON && Math.abs(z) < EPSILON) {
continue;
}

offsets.push([x, z]);
}
}

offsets.sort((a, b) => {
return (
a[0] ** 2 + a[1] ** 2 -
(b[0] ** 2 + b[1] ** 2)
);
});

const surfaceCenter = surface.center ?? [0, 0, 0];

const localTopY =
tableDimensions.centerY + tableDimensions.height / 2;

const topWorldY =
tableObject.position[1] + localTopY;

const tableRotation = tableObject.rotation ?? [0, 0, 0];

const itemRotation = [
0,
tableRotation[1] ?? 0,
0,
];

const angle = itemRotation[1];
const cos = Math.cos(angle);
const sin = Math.sin(angle);

for (const [offsetX, offsetZ] of offsets) {
const localX = surfaceCenter[0] + offsetX;
const localZ = surfaceCenter[2] + offsetZ;

const [worldX, worldZ] = localToWorldXZ(
localX,
localZ,
tableObject
);

const itemCenterX = dimensions.centerX ?? 0;
const itemCenterZ = dimensions.centerZ ?? 0;

const position = [
worldX - itemCenterX * cos - itemCenterZ * sin,
topWorldY - (
(dimensions.centerY ?? 0) -
dimensions.height / 2
),
worldZ + itemCenterX * sin - itemCenterZ * cos,
];

if (
!canFitObjectOnFurnitureSurface(
position,
dimensions,
itemRotation,
tableObject,
tableDimensions,
surface
)
) {
continue;
}

const collides = objects.some(otherObject => {
if (otherObject.id === tableObject.id) return false;

if (
otherObject.supportSurface !== 'furniture' ||
otherObject.supportObjectId !== tableObject.id
) {
return false;
}

const otherDimensions = objectDimensions[otherObject.id];

if (!otherDimensions) return false;

return objectsCollide(
position,
dimensions,
itemRotation,
otherObject.position,
otherDimensions,
otherObject.rotation
);
});

if (collides) continue;

return {
position,
rotation: itemRotation,
supportSurface: 'furniture',
supportObjectId: tableObject.id,
supportSurfaceId: surface.id,
};
}
}
}

return null;
}

// Поиск свободного места на полу.
export function findFloorPlacement(
room,
dimensions,
objects,
objectDimensions
) {
if (!dimensions) return null;

const bounds = getRoomBounds(room);

if (!bounds) return null;

const centerX = (bounds.minX + bounds.maxX) / 2;
const centerZ = (bounds.minZ + bounds.maxZ) / 2;

const bottomOffset =
(dimensions.centerY ?? 0) - dimensions.height / 2;

const positionY = -bottomOffset;

const candidates = [];

for (
let x = bounds.minX;
x <= bounds.maxX + EPSILON;
x += 0.25
) {
for (
let z = bounds.minZ;
z <= bounds.maxZ + EPSILON;
z += 0.25
) {
candidates.push([x, z]);
}
}

candidates.sort((a, b) => {
const distanceA =
(a[0] - centerX) ** 2 +
(a[1] - centerZ) ** 2;

const distanceB =
(b[0] - centerX) ** 2 +
(b[1] - centerZ) ** 2;

return distanceA - distanceB;
});

for (const [x, z] of candidates) {
const position = [x, positionY, z];
const rotation = [0, 0, 0];

if (
!canFitObjectOnFloor(
room,
position,
dimensions,
rotation
)
) {
continue;
}

const collides = objects.some(otherObject => {
if (otherObject.supportSurface !== 'floor') return false;

const otherDimensions = objectDimensions[otherObject.id];

if (!otherDimensions) return false;

return objectsCollide(
position,
dimensions,
rotation,
otherObject.position,
otherDimensions,
otherObject.rotation
);
});

if (collides) continue;

return {
position,
rotation,
supportSurface: 'floor',
supportObjectId: null,
supportSurfaceId: null,
};
}

return null;
}
