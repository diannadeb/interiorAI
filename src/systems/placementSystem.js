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
