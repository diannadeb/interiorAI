import { useState, useCallback } from 'react';
import './App.css';
import Room3D from './components/Room3D';
import { getRoomById } from './store/roomStore';
import { products } from './data/products';
import { categories } from './data/categories';
import {
getPlacementRules,
canPlaceOnSurface,
canFitObjectOnFloor,
} from './systems/placementSystem';

function App() {
const [search, setSearch] = useState('');
const [objects, setObjects] = useState([]);
const [selectedObjectId, setSelectedObjectId] = useState(null);
const [objectDimensions, setObjectDimensions] = useState({});
const [interactionMode, setInteractionMode] = useState('view');
const [moveStartPosition, setMoveStartPosition] = useState(null);

const currentRoom = getRoomById('room-1');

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
const rules = getPlacementRules(product);
const defaultSurface = rules.allowedSurfaces[0] ?? null;

if (!defaultSurface || !canPlaceOnSurface(product, defaultSurface)) {
return;
}

const column = objects.length % 3;
const row = Math.floor(objects.length / 3);

const newObject = {
id: crypto.randomUUID(),
productId: product.id,
position: [(column - 1) * 1.5, 0, row * 1.5],
rotation: [0, 0, 0],
supportSurface: defaultSurface,
};

setObjects(previous => [...previous, newObject]);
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

setObjects(previous =>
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

if (!currentObject) return false;

const product = products.find(
item => item.id === currentObject.productId
);

if (!product) return false;

const rules = getPlacementRules(product);
const dimensions = objectDimensions[objectId];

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

setObjects(previous =>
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

function removeSelectedObject() {
if (!selectedObjectId) return;

setObjects(previous =>
previous.filter(object => object.id !== selectedObjectId)
);

setObjectDimensions(previous => {
const updated = { ...previous };
delete updated[selectedObjectId];
return updated;
});

setSelectedObjectId(null);
setMoveStartPosition(null);
setInteractionMode('view');
}

return (
<div className="app">
<header className="topbar">
<div className="logo">interior<span>AI</span></div>
<div className="topbar-right">Мой проект <span>●</span></div>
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

<button onClick={() => addProduct(product)}>+</button>
</div>
))}
</div>
</aside>

<section className="room-section">
<div className="room-heading">
<div>
<h1>Моя комната</h1>
<p className="muted">Создайте интерьер своей мечты</p>
</div>

<button className="view-button">Вид сверху</button>
</div>

<div className="room">
<Room3D
room={currentRoom}
objects={objects}
selectedObjectId={selectedObjectId}
interactionMode={interactionMode}
onSelectObject={handleSelectObject}
onClearSelection={clearSelection}
onMoveObject={moveObject}
onStepObject={stepObject}
onDimensions={handleDimensions}
/>
</div>

<div className="room-footer">
<span>Добавлено предметов: {objects.length}</span>

{interactionMode === 'selected' && selectedObjectId && (
<>
<button onClick={startMoving}>
Переместить
</button>

<button onClick={removeSelectedObject}>
Удалить
</button>
</>
)}

{interactionMode === 'moving' && (
<>
<button onClick={confirmMoving}>
✓ Подтвердить
</button>

<button onClick={cancelMoving}>
✕ Отменить
</button>
</>
)}

<button
onClick={() => {
if (interactionMode === 'moving') return;

setObjects([]);
setObjectDimensions({});
setSelectedObjectId(null);
setMoveStartPosition(null);
setInteractionMode('view');
}}
>
Очистить комнату
</button>
</div>

<div className="ai-search">
<div>
<strong>Что хотите добавить?</strong>
<p className="muted">Опишите предмет, который ищете</p>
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
