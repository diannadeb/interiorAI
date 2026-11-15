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

export function getRoomBounds(room) {
const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3) return null;

const xCoordinates = outline.map(point => point[0]);
const zCoordinates = outline.map(point => point[1]);

return {
minX: Math.min(...xCoordinates),
maxX: Math.max(...xCoordinates),
minZ: Math.min(...zCoordinates),
maxZ: Math.max(...zCoordinates),
};
}

const EPSILON = 0.000001;

// Проверяем, лежит ли точка на отрезке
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

// Проверяем, находится ли точка внутри комнаты
export function isPointInsideRoom(room, point) {
const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3) return false;

let inside = false;

for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
const current = outline[i];
const previous = outline[j];

if (isPointOnSegment(point, previous, current)) {
return true;
}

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

// Проверяем, пересекаются ли два отрезка
function segmentsIntersect(a, b, c, d) {
function orientation(p, q, r) {
return (
(q[0] - p[0]) * (r[1] - p[1]) -
(q[1] - p[1]) * (r[0] - p[0])
);
}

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

// Проверяем, находится ли точка строго внутри прямоугольника
function isPointStrictlyInsideRectangle(point, corners) {
const xs = corners.map(corner => corner[0]);
const zs = corners.map(corner => corner[1]);

return (
point[0] > Math.min(...xs) + EPSILON &&
point[0] < Math.max(...xs) - EPSILON &&
point[1] > Math.min(...zs) + EPSILON &&
point[1] < Math.max(...zs) - EPSILON
);
}

// Проверяем, помещается ли весь предмет на полу
export function canFitObjectOnFloor(
room,
position,
dimensions,
rotation = [0, 0, 0]
) {
if (!dimensions || !position) return false;

const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3) return false;

const {
width,
depth,
centerX = 0,
centerZ = 0,
} = dimensions;

if (
!Number.isFinite(width) ||
!Number.isFinite(depth) ||
width <= 0 ||
depth <= 0
) {
return false;
}

const [x, , z] = position;
const angle = rotation[1] ?? 0;

const halfWidth = width / 2;
const halfDepth = depth / 2;

const localCorners = [
[-halfWidth, -halfDepth],
[halfWidth, -halfDepth],
[halfWidth, halfDepth],
[-halfWidth, halfDepth],
];

const cos = Math.cos(angle);
const sin = Math.sin(angle);

const centerOffsetX = centerX * cos + centerZ * sin;
const centerOffsetZ = -centerX * sin + centerZ * cos;

const worldCenterX = x + centerOffsetX;
const worldCenterZ = z + centerOffsetZ;

const corners = localCorners.map(([localX, localZ]) => [
worldCenterX + localX * cos + localZ * sin,
worldCenterZ - localX * sin + localZ * cos,
]);

// Все углы предмета должны находиться внутри комнаты
const allCornersInside = corners.every(corner =>
isPointInsideRoom(room, corner)
);

if (!allCornersInside) return false;

// Проверяем пересечения сторон предмета со стенами комнаты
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

// Проверяем, не попала ли граница комнаты внутрь предмета
for (const roomPoint of outline) {
if (isPointStrictlyInsideRectangle(roomPoint, corners)) {
return false;
}
}

return true;
}
