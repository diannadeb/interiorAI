import { useState } from 'react';

export default function ProductCatalog({
products,
categories,
search,
onSearchChange,
onAddProduct,
}) {
const [selectedCategory, setSelectedCategory] = useState('all');
const [selectedSubcategory, setSelectedSubcategory] = useState('all');

const currentCategory = categories.find(
(category) => category.id === selectedCategory
);

const filteredProducts = products.filter((product) => {
const matchesCategory =
selectedCategory === 'all' ||
product.category === selectedCategory;

const matchesSubcategory =
selectedSubcategory === 'all' ||
product.subcategory === selectedSubcategory;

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
setSelectedSubcategory('all');
}

return (
<aside className="sidebar catalog">
<div className="catalog-top">
<h2>Каталог</h2>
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
<span className="category-icon">⌂</span>
<span>Всё</span>
</button>

{categories.map((category) => {
const icons = {
furniture: '🪑',
decor: '🪴',
lighting: '💡',
textiles: '🧶',
};

return (
<button
key={category.id}
className={`category-button ${selectedCategory === category.id ? 'active' : ''}`}
onClick={() => handleCategoryChange(category.id)}
>
<span className="category-icon">
{icons[category.id] || '•'}
</span>
<span>{category.name}</span>
</button>
);
})}
</div>


{currentCategory && (
<div className="catalog-subcategories">
<button
className={
selectedSubcategory === 'all'
? 'subcategory-button active'
: 'subcategory-button'
}
onClick={() => setSelectedSubcategory('all')}
>
Все
</button>

{currentCategory.subcategories.map((subcategory) => (
<button
key={subcategory.id}
className={
selectedSubcategory === subcategory.id
? 'subcategory-button active'
: 'subcategory-button'
}
onClick={() =>
setSelectedSubcategory(subcategory.id)
}
>
{subcategory.name}
</button>
))}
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
