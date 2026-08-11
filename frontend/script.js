// ============================================
// CONFIGURATION
// ============================================

// For deployed backend on Render:
//const API_URL = 'https://live-query-filter-api.onrender.com';

// For local testing:
const API_URL = 'http://localhost:5000';

// ============================================
// DOM ELEMENTS
// ============================================

const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const categoryFilters = document.getElementById('categoryFilters');
const productGrid = document.getElementById('productGrid');
const pagination = document.getElementById('pagination');
const resultsCount = document.getElementById('resultsCount');
const totalItems = document.getElementById('totalItems');
const limitSelect = document.getElementById('limitSelect');

// ============================================
// STATE
// ============================================

let currentPage = 1;
let currentLimit = 12;
let currentSearch = '';
let currentCategories = [];
let totalPages = 1;
let allCategories = [];
let isFetching = false;

// Debounce timer
let debounceTimer = null;

// ============================================
// FETCH CATEGORIES
// ============================================

async function fetchCategories() {
    try {
        const response = await fetch(`${API_URL}/api/categories`);
        const data = await response.json();
        
        if (data.success) {
            allCategories = data.data;
            renderCategories(allCategories);
        }
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

// ============================================
// RENDER CATEGORIES
// ============================================

function renderCategories(categories) {
    categoryFilters.innerHTML = categories.map(category => `
        <button class="category-chip" data-category="${category}">
            ${category}
        </button>
    `).join('');
    
    // Add event listeners to category chips
    document.querySelectorAll('.category-chip').forEach(chip => {
        chip.addEventListener('click', function() {
            const category = this.dataset.category;
            this.classList.toggle('active');
            toggleCategory(category);
        });
    });
}

// ============================================
// TOGGLE CATEGORY
// ============================================

function toggleCategory(category) {
    const index = currentCategories.indexOf(category);
    if (index === -1) {
        currentCategories.push(category);
    } else {
        currentCategories.splice(index, 1);
    }
    currentPage = 1;
    fetchProducts();
}

// ============================================
// FETCH PRODUCTS
// ============================================

async function fetchProducts() {
    if (isFetching) return;
    
    isFetching = true;
    productGrid.innerHTML = '<div class="loading">Loading products</div>';
    
    try {
        const categoryParam = currentCategories.join(',');
        const url = `${API_URL}/api/products?search=${encodeURIComponent(currentSearch)}&category=${encodeURIComponent(categoryParam)}&page=${currentPage}&limit=${currentLimit}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            const { products, pagination: paginationData } = data.data;
            totalPages = paginationData.totalPages;
            
            renderProducts(products);
            renderPagination(paginationData);
            updateStats(paginationData);
        } else {
            productGrid.innerHTML = `
                <div class="empty-state">
                    <span>❌</span>
                    <h3>Error loading products</h3>
                    <p>Please try again</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error fetching products:', error);
        productGrid.innerHTML = `
            <div class="empty-state">
                <span>❌</span>
                <h3>Failed to load products</h3>
                <p>Please check your connection</p>
            </div>
        `;
    } finally {
        isFetching = false;
    }
}

// ============================================
// RENDER PRODUCTS
// ============================================

function renderProducts(products) {
    if (!products || products.length === 0) {
        productGrid.innerHTML = `
            <div class="empty-state">
                <span>🔍</span>
                <h3>No products found</h3>
                <p>Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }
    
    productGrid.innerHTML = products.map(product => {
        const svgFallback = `data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='300' height='200' fill='%23dfe6e9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%23636e72'%3E${encodeURIComponent(product.title)}%3C/text%3E%3C/svg%3E`;
        return `
        <div class="product-card">
            <img src="${product.image}" alt="${escapeHtml(product.title)}" class="product-image" loading="lazy" onerror="this.onerror=null;this.src='${svgFallback}';">
            <div class="product-info">
                <h3 class="product-title">${escapeHtml(product.title)}</h3>
                <p class="product-description">${escapeHtml(product.description)}</p>
                <div class="product-meta">
                    <span class="product-category">${escapeHtml(product.category)}</span>
                    <span class="product-price">₹${product.price.toLocaleString('en-IN')}</span>
                </div>
                <div class="product-meta" style="margin-top:6px;">
                    <span class="product-rating">⭐ ${product.rating || 0}</span>
                    <span style="font-size:0.75rem;color:var(--gray);">${product.inStock ? '✅ In Stock' : '❌ Out of Stock'}</span>
                </div>
            </div>
        </div>
    `;
    }).join('');
}

// ============================================
// RENDER PAGINATION
// ============================================

function renderPagination(paginationData) {
    const { currentPage, totalPages, hasPrevPage, hasNextPage } = paginationData;
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let html = `
        <button ${!hasPrevPage ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})">◀</button>
    `;
    
    // Show page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === currentPage) {
            html += `<button class="active">${i}</button>`;
        } else if (i <= 3 || i > totalPages - 3 || Math.abs(i - currentPage) <= 1) {
            html += `<button onclick="goToPage(${i})">${i}</button>`;
        } else if (i === 4 && currentPage > 5) {
            html += `<button disabled>...</button>`;
        } else if (i === totalPages - 3 && currentPage < totalPages - 4) {
            html += `<button disabled>...</button>`;
        }
    }
    
    html += `
        <button ${!hasNextPage ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})">▶</button>
    `;
    
    pagination.innerHTML = html;
}

// ============================================
// UPDATE STATS
// ============================================

function updateStats(paginationData) {
    const { totalItems: total, currentPage, itemsPerPage } = paginationData;
    const start = (currentPage - 1) * itemsPerPage + 1;
    const end = Math.min(currentPage * itemsPerPage, total);
    
    if (total === 0) {
        resultsCount.textContent = 'Showing 0 results';
        totalItems.textContent = '0 items';
        return;
    }
    
    resultsCount.textContent = `Showing ${start}-${end} of ${total} results`;
    totalItems.textContent = `${total} items`;
}

// ============================================
// GO TO PAGE
// ============================================

function goToPage(page) {
    if (page < 1 || page > totalPages || page === currentPage) return;
    currentPage = page;
    fetchProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================
// DEBOUNCED SEARCH
// ============================================

function handleSearch(e) {
    const value = e.target.value;
    currentSearch = value;
    clearSearch.style.display = value ? 'block' : 'none';
    currentPage = 1;
    
    // Clear existing timer
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }
    
    // Set new timer (300ms delay)
    debounceTimer = setTimeout(() => {
        fetchProducts();
    }, 300);
}

// ============================================
// CLEAR SEARCH
// ============================================

function clearSearchInput() {
    searchInput.value = '';
    currentSearch = '';
    clearSearch.style.display = 'none';
    currentPage = 1;
    fetchProducts();
    searchInput.focus();
}

// ============================================
// LIMIT CHANGE
// ============================================

function handleLimitChange(e) {
    currentLimit = parseInt(e.target.value);
    currentPage = 1;
    fetchProducts();
}

// ============================================
// HELPERS
// ============================================

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// EVENT LISTENERS
// ============================================

searchInput.addEventListener('input', handleSearch);
clearSearch.addEventListener('click', clearSearchInput);
limitSelect.addEventListener('change', handleLimitChange);

// Make goToPage globally accessible
window.goToPage = goToPage;

// ============================================
// INIT
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    fetchCategories();
    fetchProducts();
});