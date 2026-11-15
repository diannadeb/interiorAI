import { useState } from 'react';
import './App.css';

const products = [
{ id: 1, name: 'Напольная лампа', category: 'Освещение', price: '5 990 ₽', emoji: '💡' },
{ id: 2, name: 'Мягкое кресло', category: 'Мебель', price: '12 500 ₽', emoji: '🪑' },
{ id: 3, name: 'Журнальный столик', category: 'Мебель', price: '8 200 ₽', emoji: '🪵' },
{ id: 4, name: 'Декоративная ваза', category: 'Декор', price: '1 490 ₽', emoji: '🏺' },
];

function App() {
const [search, setSearch] = useState('');
const [selected, setSelected] = useState([]);

const filteredProducts = products.filter(product =>
product.name.toLowerCase().includes(search.toLowerCase()) ||
product.category.toLowerCase().includes(search.toLowerCase())
);

function addProduct(product) {
setSelected([...selected, product]);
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
<span>{product.price}</span>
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
<div className="room-label">3D ПРОСТРАНСТВО</div>
<div className="room-scene">
<div className="window"></div>
<div className="sofa">SOFA</div>
<div className="table"></div>
<div className="plant">🌿</div>
{selected.map((item, index) => (
<div className="added-item" key={`${item.id}-${index}`}>
{item.emoji}
</div>
))}
</div>
</div>

<div className="room-footer">
<span>Добавлено предметов: {selected.length}</span>
<button onClick={() => setSelected([])}>Очистить комнату</button>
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
