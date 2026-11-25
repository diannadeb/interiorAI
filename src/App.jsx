import { useState, useCallback, useMemo } from 'react';
import './App.css';
import Room3D from './components/Room3D';
import { getRooms } from './store/roomStore';
import { products } from './data/products';
import { categories } from './data/categories';
import {
getPlacementRules,
canPlaceOnSurface,
canFitObjectOnFloor,
objectsCollide,
} from './systems/placementSystem';

function App() {
const [search, setSearch] = useState('');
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
const [moveStartPosition, setMoveStartPosition] = useState(null);
const [rotationStart, setRotationStart] = useState(null);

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
const categoryName = categories.find(
category => category.id === product.category
)?.name ?? '';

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
if (
interactionMode === 'moving' ||
interactionMode === 'rotating'
) {
return;
}

setSelectedObjectId(objectId);
setInteractionMode('selected');
}

function clearSelection() {
if (
interactionMode === 'moving' ||
interactionMode === 'rotating'
) {
return;
}

setSelectedObjectId(null);
setInteractionMode('view');
}

function addProduct(product) {
const rules = getPlacementRules(product);
const defaultSurface = rules.allowedSurfaces[0] ?? null;

if (
!defaultSurface ||
!canPlaceOnSurface(product, defaultSurface)
) {
return;
}

const column = objects.length % 3;
const row = Math.floor(objects.length / 3);

const newId =
globalThis.crypto?.randomUUID?.() ??
`object-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const newObject = {
id: newId,
productId: product.id,
position: [(column - 1) * 1.5, 0, row * 1.5],
rotation: [0, 0, 0],
supportSurface: defaultSurface,
};

updateCurrentRoom(previous => [...previous, newObject]);
}

function startMoving() {
const selectedObject = objects.find(
object => object.id === selectedObjectId
);

if (!selectedObject) return;

setMoveStartPosition([...selectedObject.position]);
setInteractionMode('moving');
}

function confirmMoving() {
setMoveStartPosition(null);
setInteractionMode('selected');
}

function cancelMoving() {
if (!selectedObjectId || !moveStartPosition) return;

updateCurrentRoom(previous =>
previous.map(object =>
object.id === selectedObjectId
? { ...object, position: [...moveStartPosition] }
: object
)
);

setMoveStartPosition(null);
setInteractionMode('selected');
}

function moveObject(objectId, newPosition) {
const currentObject = objects.find(
object => object.id === objectId
);

if (!currentObject || !currentRoom) return false;

const product = products.find(
item => item.id === currentObject.productId
);

if (!product) return false;

const rules = getPlacementRules(product);
const dimensions = objectDimensions[objectId];

if (!dimensions) return false;

const safePosition = [...newPosition];

if (!rules.canMoveVertically) {
safePosition[1] = currentObject.position[1];
}

if (currentObject.supportSurface === 'floor') {
if (
!canFitObjectOnFloor(
currentRoom,
safePosition,
dimensions,
currentObject.rotation
)
) {
return false;
}
}

for (const otherObject of objects) {
if (otherObject.id === objectId) continue;

if (
otherObject.supportSurface !== currentObject.supportSurface
) {
continue;
}

const otherDimensions = objectDimensions[otherObject.id];

if (!otherDimensions) continue;

if (
objectsCollide(
safePosition,
dimensions,
currentObject.rotation,
otherObject.position,
otherDimensions,
otherObject.rotation
)
) {
return false;
}
}

updateCurrentRoom(previous =>
previous.map(object =>
object.id === objectId
? { ...object, position: safePosition }
: object
)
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

function startRotating() {
const selectedObject = objects.find(
object => object.id === selectedObjectId
);

if (!selectedObject) return;

const product = products.find(
item => item.id === selectedObject.productId
);

if (!product || !getPlacementRules(product).canRotate) {
return;
}

setRotationStart([
...(selectedObject.rotation ?? [0, 0, 0]),
]);

setInteractionMode('rotating');
}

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

for (const otherObject of objects) {
if (otherObject.id === objectId) continue;

if (
otherObject.supportSurface !== currentObject.supportSurface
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

updateCurrentRoom(previous =>
previous.map(object =>
object.id === objectId
? { ...object, rotation: safeRotation }
: object
)
);

return true;
}

function stepObjectRotation(delta) {
const currentObject = objects.find(
object => object.id === selectedObjectId
);

if (!currentObject) return;

const currentRotation = currentObject.rotation ?? [0, 0, 0];

const newRotation = [
currentRotation[0],
currentRotation[1] + delta,
currentRotation[2],
];

rotateObject(selectedObjectId, newRotation);
}

function confirmRotating() {
setRotationStart(null);
setInteractionMode('selected');
}

function cancelRotating() {
if (!selectedObjectId || !rotationStart) return;

updateCurrentRoom(previous =>
previous.map(object =>
object.id === selectedObjectId
? { ...object, rotation: [...rotationStart] }
: object
)
);

setRotationStart(null);
setInteractionMode('selected');
}

function removeSelectedObject() {
if (!selectedObjectId) return;

updateCurrentRoom(previous =>
previous.filter(object => object.id !== selectedObjectId)
);

setObjectDimensions(previous => {
const updated = { ...previous };
delete updated[selectedObjectId];
return updated;
});

setSelectedObjectId(null);
setMoveStartPosition(null);
setRotationStart(null);
setInteractionMode('view');
}

function switchRoom(roomId) {
if (interactionMode === 'moving') {
cancelMoving();
}

if (interactionMode === 'rotating') {
cancelRotating();
}

setCurrentRoomId(roomId);
setSelectedObjectId(null);
setMoveStartPosition(null);
setRotationStart(null);
setInteractionMode('view');
}

function clearRoom() {
if (
interactionMode === 'moving' ||
interactionMode === 'rotating'
) {
return;
}

updateCurrentRoom(() => []);

setObjectDimensions(previous => {
const updated = { ...previous };

objects.forEach(object => {
delete updated[object.id];
});

return updated;
});

setSelectedObjectId(null);
setMoveStartPosition(null);
setRotationStart(null);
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

<main className="workspace">
<aside className="sidebar">
<h2>Каталог</h2>
<p className="muted">Предметы интерьера</p>

<input
className="search"
placeholder="Найти мебель..."
value={search}
onChange={event => setSearch(event.target.value)}
/>

<div className="product-list">
{filteredProducts.map(product => (
<div className="product" key={product.id}>
<div className="product-icon">{product.emoji}</div>

<div className="product-info">
<strong>{product.name}</strong>
<span>
{product.price.toLocaleString('ru-RU')} ₽
</span>
</div>

<button onClick={() => addProduct(product)}>
+
</button>
</div>
))}
</div>
</aside>

<section className="room-section">
<div className="room-heading">
<div>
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

{interactionMode === 'rotating' && (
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
onClick={confirmRotating}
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
onClick={cancelRotating}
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
onRotateStep={stepObjectRotation}
onDimensions={handleDimensions}
onStartMoving={startMoving}
onStartRotating={startRotating}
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
placeholder="Например: уютная напольная лампа..."
onChange={event => setSearch(event.target.value)}
/>
</div>
</section>
</main>
</div>
);
}

export default App;

