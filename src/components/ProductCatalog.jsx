import { useState } from 'react';

export default function ProductCatalog({
products,
categories,
search,
onSearchChange,
onAddProduct,
onClose,
}) {
const [selectedCategory, setSelectedCategory] = useState('all');

const [selectedSubcategories, setSelectedSubcategories] = useState([]);
const [showFilters, setShowFilters] = useState(false);

const currentCategory = categories.find(
(category) => category.id === selectedCategory
);

const filteredProducts = products.filter((product) => {
const matchesCategory =
selectedCategory === 'all' ||
product.category === selectedCategory;

const matchesSubcategory =
selectedSubcategories.length === 0 ||
selectedSubcategories.includes(product.subcategory);

const query = search.trim().toLowerCase();

const categoryName = categories.find(
(category) => category.id === product.category
)?.name || '';

const subcategoryName = categories
.find((category) => category.id === product.category)
?.subcategories.find(
(subcategory) => subcategory.id === product.subcategory
)?.name || '';

const searchableText = [
product.name,
product.description,
categoryName,
subcategoryName,
...(product.tags || []),
]
.join(' ')
.toLowerCase();

const matchesSearch =
query === '' || searchableText.includes(query);

return (
matchesCategory &&
matchesSubcategory &&
matchesSearch
);
});

function handleCategoryChange(categoryId) {
setSelectedCategory(categoryId);
setSelectedSubcategories([]);
}
function toggleSubcategory(subcategoryId) {
setSelectedSubcategories((current) =>
current.includes(subcategoryId)
? current.filter((id) => id !== subcategoryId)
: [...current, subcategoryId]
);
}

return (
<aside className="sidebar catalog">
<div className="catalog-top">

<div className="catalog-heading">
<h2>Каталог</h2>

<button
className="catalog-close-button"
onClick={onClose}
aria-label="Закрыть каталог"
>
×
</button>
</div>

<p className="catalog-subtitle">
Выбирай предметы для своей комнаты
</p>

<input
className="search catalog-search"
type="text"
placeholder="Поиск товаров..."
value={search}
onChange={(event) => onSearchChange(event.target.value)}
/>

<div className="catalog-categories">
<button
className={`category-button ${selectedCategory === 'all' ? 'active' : ''}`}
onClick={() => handleCategoryChange('all')}
>
Всё
</button>

{categories.map((category) => (
<button
key={category.id}
className={`category-button ${selectedCategory === category.id ? 'active' : ''}`}
onClick={() => handleCategoryChange(category.id)}
>
{category.name}
</button>
))}
</div>


<div className="catalog-filter-toolbar">
<button
className={`filter-open-button ${
selectedSubcategories.length > 0 ? 'has-filters' : ''
}`}
onClick={() => setShowFilters((value) => !value)}
>
<span>Фильтры</span>
<span className="filter-button-icon">☷</span>

{selectedSubcategories.length > 0 && (
<span className="filter-counter">
{selectedSubcategories.length}
</span>
)}
</button>

{selectedSubcategories.length > 0 && (
<button
className="filter-reset-button"
onClick={() => setSelectedSubcategories([])}
>
Сбросить
</button>
)}
</div>

{showFilters && (
<div className="filter-panel">
<div className="filter-panel-header">
<div>
<strong>Подкатегории</strong>
<p>Можно выбрать несколько вариантов</p>
</div>

<button
className="filter-close-button"
onClick={() => setShowFilters(false)}
aria-label="Закрыть фильтры"
>
×
</button>
</div>

{(selectedCategory === 'all'
? categories
: categories.filter(
(category) => category.id === selectedCategory
)
).map((category) => (
<div className="filter-group" key={category.id}>
<div className="filter-group-title">
{category.name}
</div>

<div className="filter-options">
{category.subcategories.map((subcategory) => {
const isSelected = selectedSubcategories.includes(
subcategory.id
);

return (
<button
key={subcategory.id}
className={`filter-option ${
isSelected ? 'selected' : ''
}`}
onClick={() => toggleSubcategory(subcategory.id)}
>
<span>{subcategory.name}</span>

<span className="filter-check">
{isSelected ? '✓' : ''}
</span>
</button>
);
})}
</div>
</div>
))}

<button
className="filter-done-button"
onClick={() => setShowFilters(false)}
>
Готово
</button>
</div>
)}


<div className="catalog-count">
Найдено товаров: {filteredProducts.length}
</div>
</div>

<div className="product-list">
{filteredProducts.length > 0 ? (
<div className="product-grid">
{filteredProducts.map((product) => (
<article className="product-card" key={product.id}>
<div className="product-image-wrap">
{product.image ? (
<img
className="product-image"
src={product.image}
alt={product.name}
onError={(event) => {
event.currentTarget.style.display = 'none';
event.currentTarget.parentElement.classList.add(
'image-missing'
);
}}
/>
) : (
<div className="product-image-placeholder">
Нет изображения
</div>
)}
</div>

<div className="product-card-info">
<div className="product-card-text">
<strong>{product.name}</strong>
<span>
{product.price.toLocaleString('ru-RU')} ₽
</span>
</div>

<button
className="product-add-button"
onClick={() => onAddProduct(product)}
disabled={!product.model3D}
title={
product.model3D
? 'Добавить в комнату'
: '3D-модель пока не добавлена'
}
>
+
</button>
</div>

{!product.model3D && (
<small className="product-unavailable">
3D-модель пока не добавлена
</small>
)}
</article>
))}
</div>
) : (
<div className="catalog-empty">
Ничего не найдено
</div>
)}
</div>
</aside>
);
}
