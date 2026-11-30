import { useState, useCallback, useMemo } from 'react';
import './App.css';
import ProductCatalog from './components/ProductCatalog';
import Room3D from './components/Room3D';
import { getRooms } from './store/roomStore';
import { products } from './data/products';
import { categories } from './data/categories';

import {
getPlacementRules,
canFitObjectOnFloor,
canFitObjectOnFurnitureSurface,
findFurniturePlacement,
findFloorPlacement,
getObjectDimensions,
objectsCollide,
} from './systems/placementSystem';

function App() {
const [search, setSearch] = useState('');

const [isMobileCatalogOpen, setIsMobileCatalogOpen] = useState(false);

const [isCatalogCollapsed, setIsCatalogCollapsed] = useState(false);

const [rooms, setRooms] = useState(() =>
getRooms().map(room => ({
...room,
furniture: [...(room.furniture ?? [])],
}))
);

const [currentRoomId, setCurrentRoomId] = useState(
() => getRooms()[0]?.id
);

const [selectedObjectId, setSelectedObjectId] = useState(null);
const [objectDimensions, setObjectDimensions] = useState({});
const [interactionMode, setInteractionMode] = useState('view');
const [editStart, setEditStart] = useState(null);

const currentRoom = useMemo(
() => rooms.find(room => room.id === currentRoomId),
[rooms, currentRoomId]
);

const objects = currentRoom?.furniture ?? [];

const handleDimensions = useCallback((objectId, dimensions) => {
setObjectDimensions(previous => {
const current = previous[objectId];

if (
current &&
current.width === dimensions.width &&
current.height === dimensions.height &&
current.depth === dimensions.depth &&
current.centerX === dimensions.centerX &&
current.centerY === dimensions.centerY &&
current.centerZ === dimensions.centerZ
) {
return previous;
}

return {
...previous,
[objectId]: dimensions,
};
});
}, []);

const filteredProducts = products.filter(product => {
const categoryName =
categories.find(category => category.id === product.category)?.name ?? '';

const query = search.toLowerCase();

return (
product.name.toLowerCase().includes(query) ||
product.category.toLowerCase().includes(query) ||
categoryName.toLowerCase().includes(query) ||
product.tags.some(tag => tag.toLowerCase().includes(query))
);
});

function updateCurrentRoom(update) {
setRooms(previous =>
previous.map(room =>
room.id === currentRoomId
? { ...room, furniture: update(room.furniture ?? []) }
: room
)
);
}

function handleSelectObject(objectId) {
if (interactionMode === 'moving') return;

setSelectedObjectId(objectId);
setInteractionMode('selected');
}

function clearSelection() {
if (interactionMode === 'moving') return;

setSelectedObjectId(null);
setInteractionMode('view');
}

function addProduct(product) {
if (!currentRoom || !product.model3D) return;

const rules = getPlacementRules(product);

const dimensions = getObjectDimensions(product);

if (!dimensions) return;

const newId =
globalThis.crypto?.randomUUID?.() ??
`object-${Date.now()}-${Math.random().toString(36).slice(2)}`;

let placement = null;

if (rules.allowedSurfaces.includes('furniture')) {
placement = findFurniturePlacement(
product,
dimensions,
objects,
objectDimensions,
products
);
}

if (!placement && rules.allowedSurfaces.includes('floor')) {
placement = findFloorPlacement(
currentRoom,
dimensions,
objects,
objectDimensions
);
}

if (!placement) return;

const newObject = {
id: newId,
productId: product.id,
position: placement.position,
rotation: placement.rotation,
supportSurface: placement.supportSurface,
supportObjectId: placement.supportObjectId,
supportSurfaceId: placement.supportSurfaceId,
};

updateCurrentRoom(previous => [...previous, newObject]);
}

// Сохраняем исходное положение стола и всех предметов на нём.
function startMoving() {
const selectedObject = objects.find(
object => object.id === selectedObjectId
);

if (!selectedObject) return;

const attachedObjects = objects
.filter(object => object.supportObjectId === selectedObjectId)
.map(object => ({
id: object.id,
position: [...object.position],
rotation: [...(object.rotation ?? [0, 0, 0])],
}));

setEditStart({
position: [...selectedObject.position],
rotation: [...(selectedObject.rotation ?? [0, 0, 0])],
attachedObjects,
});

setInteractionMode('moving');
}

function confirmMoving() {
setEditStart(null);
setInteractionMode('selected');
}

// Отмена восстанавливает и выбранный предмет, и его содержимое.
function cancelMoving() {
if (!selectedObjectId || !editStart) return;

updateCurrentRoom(previous =>
previous.map(object => {
if (object.id === selectedObjectId) {
return {
...object,
position: [...editStart.position],
rotation: [...editStart.rotation],
};
}

const savedChild = editStart.attachedObjects?.find(
child => child.id === object.id
);

if (savedChild) {
return {
...object,
position: [...savedChild.position],
rotation: [...savedChild.rotation],
};
}

return object;
})
);

setEditStart(null);
setInteractionMode('selected');
}

// Перемещение стола автоматически перемещает все предметы на нём.
function moveObject(objectId, newPosition) {
const currentObject = objects.find(
object => object.id === objectId
);

if (!currentObject || !currentRoom) return false;

const product = products.find(
item => item.id === currentObject.productId
);

const dimensions = objectDimensions[objectId];

if (!product || !dimensions) return false;

const rules = getPlacementRules(product);
const rotation = currentObject.rotation ?? [0, 0, 0];

const x = newPosition[0];
const z = newPosition[2];

// Высота, при которой предмет касается пола.
const floorY =
-((dimensions.centerY ?? 0) - dimensions.height / 2);

// Проверка столкновений с другими предметами на полу.
function hasFloorCollision(position) {
return objects.some(otherObject => {
if (otherObject.id === objectId) return false;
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
}

// Проверка столкновений с предметами на конкретном столе.
function hasFurnitureCollision(position, tableId) {
return objects.some(otherObject => {
if (otherObject.id === objectId) return false;

if (
otherObject.supportSurface !== 'furniture' ||
otherObject.supportObjectId !== tableId
) {
return false;
}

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
}

// Ищем столешницу, на которую можно поставить предмет.
function findFurnitureTarget() {
if (!rules.allowedSurfaces.includes('furniture')) {
return null;
}

const candidates = objects
.filter(object => object.id !== objectId)
.map(tableObject => {
const tableProduct = products.find(
item => item.id === tableObject.productId
);

const tableDimensions = objectDimensions[tableObject.id];

if (!tableProduct?.surfaces || !tableDimensions) {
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
(a.tableObject.position[0] - x) ** 2 +
(a.tableObject.position[2] - z) ** 2;

const distanceB =
(b.tableObject.position[0] - x) ** 2 +
(b.tableObject.position[2] - z) ** 2;

return distanceA - distanceB;
});

for (const candidate of candidates) {
const {
tableObject,
tableProduct,
tableDimensions,
} = candidate;

for (const surface of tableProduct.surfaces) {
if (surface.type !== 'horizontal') continue;

if (!surface.accepts?.includes(product.category)) {
continue;
}

const topY =
tableObject.position[1] +
tableDimensions.centerY +
tableDimensions.height / 2;

const position = [
x,
topY -
((dimensions.centerY ?? 0) -
dimensions.height / 2),
z,
];

if (
!canFitObjectOnFurnitureSurface(
position,
dimensions,
rotation,
tableObject,
tableDimensions,
surface
)
) {
continue;
}

if (hasFurnitureCollision(position, tableObject.id)) {
continue;
}

return {
position,
supportSurface: 'furniture',
supportObjectId: tableObject.id,
supportSurfaceId: surface.id,
};
}
}

return null;
}

// Ищем место на полу.
function findFloorTarget() {
if (!rules.allowedSurfaces.includes('floor')) {
return null;
}

const position = [x, floorY, z];

if (
!canFitObjectOnFloor(
currentRoom,
position,
dimensions,
rotation
)
) {
return null;
}

if (hasFloorCollision(position)) {
return null;
}

return {
position,
supportSurface: 'floor',
supportObjectId: null,
supportSurfaceId: null,
};
}

// ------------------------------------------------
// 1. Перемещение предмета, который стоит на полу
// или на другой мебели.
// ------------------------------------------------
const hasAttachedObjects = objects.some(
object => object.supportObjectId === objectId
);

if (
currentObject.supportSurface === 'furniture' ||
(
currentObject.supportSurface === 'floor' &&
!hasAttachedObjects
)
) {

// Сначала пробуем поставить предмет на мебель.
const furnitureTarget = findFurnitureTarget();

if (furnitureTarget) {
updateCurrentRoom(previous =>
previous.map(object =>
object.id === objectId
? {
...object,
...furnitureTarget,
}
: object
)
);

return true;
}

// Если мебель не подходит, пробуем пол.
const floorTarget = findFloorTarget();

if (floorTarget) {
updateCurrentRoom(previous =>
previous.map(object =>
object.id === objectId
? {
...object,
...floorTarget,
}
: object
)
);

return true;
}

return false;
}

// ------------------------------------------------
// 2. Перемещение стола и других предметов,
// которые сами стоят на полу.
// ------------------------------------------------

const safePosition = [...newPosition];

if (!rules.canMoveVertically) {
safePosition[1] = currentObject.position[1];
}

if (
!canFitObjectOnFloor(
currentRoom,
safePosition,
dimensions,
rotation
)
) {
return false;
}

if (hasFloorCollision(safePosition)) {
return false;
}

const deltaX = safePosition[0] - currentObject.position[0];
const deltaY = safePosition[1] - currentObject.position[1];
const deltaZ = safePosition[2] - currentObject.position[2];

// Все предметы, привязанные к перемещаемому столу.
const attachedObjects = objects.filter(
object => object.supportObjectId === objectId
);

const movedChildren = [];

const movedTable = {
...currentObject,
position: safePosition,
};

for (const child of attachedObjects) {
const childDimensions = objectDimensions[child.id];

if (!childDimensions) return false;

const surface = product.surfaces?.find(
item => item.id === child.supportSurfaceId
);

if (!surface) return false;

const childPosition = [
child.position[0] + deltaX,
child.position[1] + deltaY,
child.position[2] + deltaZ,
];

if (
!canFitObjectOnFurnitureSurface(
childPosition,
childDimensions,
child.rotation,
movedTable,
dimensions,
surface
)
) {
return false;
}

movedChildren.push({
...child,
position: childPosition,
});
}

// Проверяем столкновения между предметами на столе.
for (let i = 0; i < movedChildren.length; i++) {
for (let j = i + 1; j < movedChildren.length; j++) {
const first = movedChildren[i];
const second = movedChildren[j];

if (
objectsCollide(
first.position,
objectDimensions[first.id],
first.rotation,
second.position,
objectDimensions[second.id],
second.rotation
)
) {
return false;
}
}
}

// Стол и его предметы обновляются одним изменением состояния.
updateCurrentRoom(previous =>
previous.map(object => {
if (object.id === objectId) {
return {
...object,
position: safePosition,
};
}

const movedChild = movedChildren.find(
child => child.id === object.id
);

return movedChild ?? object;
})
);

return true;
}


function stepObject(objectId, dx, dz) {
const currentObject = objects.find(
object => object.id === objectId
);

if (!currentObject) return;

const step = 0.25;

const newPosition = [
currentObject.position[0] + dx * step,
currentObject.position[1],
currentObject.position[2] + dz * step,
];

moveObject(objectId, newPosition);
}

// Вращение стола одновременно вращает предметы вокруг него.
// Вращение отдельного предмета на столе остаётся независимым.
function rotateObject(objectId, newRotation) {
const currentObject = objects.find(
object => object.id === objectId
);

if (!currentObject || !currentRoom) return false;

const product = products.find(
item => item.id === currentObject.productId
);

if (!product) return false;

const rules = getPlacementRules(product);

if (!rules.canRotate) return false;

const dimensions = objectDimensions[objectId];

if (!dimensions) return false;

if (
!Array.isArray(newRotation) ||
newRotation.length !== 3 ||
!newRotation.every(Number.isFinite)
) {
return false;
}

const safeRotation = [...newRotation];

// Проверка положения предмета на полу.
if (currentObject.supportSurface === 'floor') {
if (
!canFitObjectOnFloor(
currentRoom,
currentObject.position,
dimensions,
safeRotation
)
) {
return false;
}
}

// Проверка независимого вращения предмета на столе.
if (currentObject.supportSurface === 'furniture') {
const tableObject = objects.find(
object => object.id === currentObject.supportObjectId
);

const tableProduct = tableObject
? products.find(item => item.id === tableObject.productId)
: null;

const tableDimensions = tableObject
? objectDimensions[tableObject.id]
: null;

const surface = tableProduct?.surfaces?.find(
item => item.id === currentObject.supportSurfaceId
);

if (
!tableObject ||
!tableDimensions ||
!surface ||
!canFitObjectOnFurnitureSurface(
currentObject.position,
dimensions,
safeRotation,
tableObject,
tableDimensions,
surface
)
) {
return false;
}
}

// Проверка столкновений с соседними предметами.
for (const otherObject of objects) {
if (otherObject.id === objectId) continue;

if (
otherObject.supportSurface !== currentObject.supportSurface
) {
continue;
}

if (
currentObject.supportSurface === 'furniture' &&
otherObject.supportObjectId !== currentObject.supportObjectId
) {
continue;
}

const otherDimensions = objectDimensions[otherObject.id];

if (!otherDimensions) continue;

if (
objectsCollide(
currentObject.position,
dimensions,
safeRotation,
otherObject.position,
otherDimensions,
otherObject.rotation
)
) {
return false;
}
}

const attachedObjects = objects.filter(
object => object.supportObjectId === objectId
);

const movedChildren = [];

// Если вращаем стол, рассчитываем новые позиции его предметов.
if (attachedObjects.length > 0) {
const oldAngle = currentObject.rotation?.[1] ?? 0;
const newAngle = safeRotation[1] ?? 0;
const deltaAngle = newAngle - oldAngle;

const cos = Math.cos(deltaAngle);
const sin = Math.sin(deltaAngle);

const rotatedTable = {
...currentObject,
rotation: safeRotation,
};

for (const child of attachedObjects) {
const childDimensions = objectDimensions[child.id];

if (!childDimensions) return false;

const childProduct = products.find(
item => item.id === child.productId
);

const surface = product.surfaces?.find(
item => item.id === child.supportSurfaceId
);

if (!surface || !childProduct) return false;

// Считаем положение предмета относительно центра стола.
const dx = child.position[0] - currentObject.position[0];
const dz = child.position[2] - currentObject.position[2];

// Поворачиваем относительный вектор.
const rotatedX = dx * cos + dz * sin;
const rotatedZ = -dx * sin + dz * cos;

const childPosition = [
currentObject.position[0] + rotatedX,
child.position[1],
currentObject.position[2] + rotatedZ,
];

// Сам предмет также поворачивается вместе со столом.
const childRotation = [
child.rotation[0],
child.rotation[1] + deltaAngle,
child.rotation[2],
];

if (
!canFitObjectOnFurnitureSurface(
childPosition,
childDimensions,
childRotation,
rotatedTable,
dimensions,
surface
)
) {
return false;
}

movedChildren.push({
...child,
position: childPosition,
rotation: childRotation,
});
}

// Проверяем, что после поворота предметы не пересекаются.
for (let i = 0; i < movedChildren.length; i++) {
for (let j = i + 1; j < movedChildren.length; j++) {
const first = movedChildren[i];
const second = movedChildren[j];

if (
objectsCollide(
first.position,
objectDimensions[first.id],
first.rotation,
second.position,
objectDimensions[second.id],
second.rotation
)
) {
return false;
}
}
}
}

updateCurrentRoom(previous =>
previous.map(object => {
if (object.id === objectId) {
return {
...object,
rotation: safeRotation,
};
}

const movedChild = movedChildren.find(
child => child.id === object.id
);

if (movedChild) return movedChild;

return object;
})
);

return true;
}

function removeSelectedObject() {
if (!selectedObjectId) return;

const removedIds = new Set([
selectedObjectId,
...objects
.filter(object => object.supportObjectId === selectedObjectId)
.map(object => object.id),
]);

updateCurrentRoom(previous =>
previous.filter(object => !removedIds.has(object.id))
);

setObjectDimensions(previous => {
const updated = { ...previous };

removedIds.forEach(id => {
delete updated[id];
});

return updated;
});

setSelectedObjectId(null);
setEditStart(null);
setInteractionMode('view');
}

function switchRoom(roomId) {
if (interactionMode === 'moving') {
cancelMoving();
}

setCurrentRoomId(roomId);
setSelectedObjectId(null);
setEditStart(null);
setInteractionMode('view');
}

function clearRoom() {
if (interactionMode === 'moving') return;

updateCurrentRoom(() => []);

setObjectDimensions(previous => {
const updated = { ...previous };

objects.forEach(object => {
delete updated[object.id];
});

return updated;
});

setSelectedObjectId(null);
setEditStart(null);
setInteractionMode('view');
}

return (
<div className="app">
<header className="topbar">
<div className="logo">
interior<span>AI</span>
</div>

<div className="topbar-right">
Мой проект <span>●</span>
</div>
</header>

<main
className={`workspace ${
isCatalogCollapsed ? 'catalog-collapsed' : ''
} ${isMobileCatalogOpen ? 'mobile-catalog-open' : ''}`}
>
<button
className="catalog-toggle-button"
onClick={() => setIsCatalogCollapsed(value => !value)}
aria-label={isCatalogCollapsed ? 'Показать каталог' : 'Свернуть каталог'}
title={isCatalogCollapsed ? 'Показать каталог' : 'Свернуть каталог'}
>
{isCatalogCollapsed ? '›' : '‹'}
</button>

{isMobileCatalogOpen && (
<button
className="catalog-backdrop"
onClick={() => setIsMobileCatalogOpen(false)}
aria-label="Закрыть каталог"
/>
)}

<ProductCatalog
products={products}
categories={categories}
search={search}
onSearchChange={setSearch}
onAddProduct={addProduct}
onClose={ () => setIsMobileCatalogOpen (false)  }
/>

<section className="room-section">
    
<div className="room-heading">
<button
className="mobile-catalog-open-button"
onClick={() => setIsMobileCatalogOpen(true)}
>
Каталог
</button>

<div className="room-heading-title">
<h1>{currentRoom?.name ?? 'Моя комната'}</h1>
<p className="muted">
Создайте интерьер своей мечты
</p>
</div>

<select
value={currentRoomId}
onChange={event => switchRoom(event.target.value)}
aria-label="Выбрать комнату"
>
{rooms.map(room => (
<option key={room.id} value={room.id}>
{room.name}
</option>
))}
</select>
</div>

<div
className="room"
style={{ position: 'relative' }}
>
{interactionMode === 'moving' && (
<div
style={{
position: 'absolute',
zIndex: 10,
top: '12px',
left: '50%',
transform: 'translateX(-50%)',
display: 'flex',
gap: '8px',
}}
>
<button
onClick={confirmMoving}
style={{
border: 0,
borderRadius: '9px',
padding: '10px 14px',
background: '#287b58',
color: '#ffffff',
cursor: 'pointer',
fontWeight: 600,
}}
>
✓ Подтвердить
</button>

<button
onClick={cancelMoving}
style={{
border: 0,
borderRadius: '9px',
padding: '10px 14px',
background: '#713b43',
color: '#ffffff',
cursor: 'pointer',
fontWeight: 600,
}}
>
✕ Отменить
</button>
</div>
)}

{currentRoom && (
<Room3D
room={currentRoom}
objects={objects}
selectedObjectId={selectedObjectId}
interactionMode={interactionMode}
onSelectObject={handleSelectObject}
onClearSelection={clearSelection}
onMoveObject={moveObject}
onStepObject={stepObject}
onRotateObject={rotateObject}
onDimensions={handleDimensions}
onStartMoving={startMoving}
onRemoveObject={removeSelectedObject}
/>
)}
</div>

<div className="room-footer">
<span>Добавлено предметов: {objects.length}</span>

<button onClick={clearRoom}>
Очистить комнату
</button>
</div>

<div className="ai-search">
<div>
<strong>Что хотите добавить?</strong>
<p className="muted">
Опишите предмет, который ищете
</p>
</div>

<input
placeholder="Например: уютная настольная лампа..."
onChange={event => setSearch(event.target.value)}
/>
</div>
</section>
</main>

</div>
);
}

export default App;
