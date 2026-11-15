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

// Получаем границы комнаты из контура пола
export function getRoomBounds(room) {
const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3) {
return null;
}

const xCoordinates = outline.map(point => point[0]);
const zCoordinates = outline.map(point => point[1]);

return {
minX: Math.min(...xCoordinates),
maxX: Math.max(...xCoordinates),
minZ: Math.min(...zCoordinates),
maxZ: Math.max(...zCoordinates),
};
}

// Проверяем, лежит ли точка на отрезке
function isPointOnSegment(point, start, end) {
const [x, z] = point;
const [x1, z1] = start;
const [x2, z2] = end;

const cross =
(x - x1) * (z2 - z1) -
(z - z1) * (x2 - x1);

if (Math.abs(cross) > 0.000001) {
return false;
}

return (
x >= Math.min(x1, x2) - 0.000001 &&
x <= Math.max(x1, x2) + 0.000001 &&
z >= Math.min(z1, z2) - 0.000001 &&
z <= Math.max(z1, z2) + 0.000001
);
}

// Проверяем, находится ли точка внутри контура комнаты
export function isPointInsideRoom(room, point) {
const outline = room?.geometry?.floor?.outline;

if (!outline || outline.length < 3) {
return false;
}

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

if (intersects) {
inside = !inside;
}
}

return inside;
}
