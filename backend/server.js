const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'data', 'products.json');

const readProducts = () => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading products:', error);
        return [];
    }
};

// ============================================
// SEARCH API - Supports: search, category, page, limit
// ============================================

app.get('/api/products', (req, res) => {
    try {
        const { search = '', category = '', page = 1, limit = 6 } = req.query;
        
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const searchTerm = search.toLowerCase().trim();
        
        let products = readProducts();
        
        // Filter by search term (title or description)
        if (searchTerm) {
            products = products.filter(p => 
                p.title.toLowerCase().includes(searchTerm) ||
                p.description.toLowerCase().includes(searchTerm)
            );
        }
        
        // Filter by category
        if (category) {
            const categories = category.split(',');
            products = products.filter(p => 
                categories.includes(p.category)
            );
        }
        
        // Calculate pagination
        const total = products.length;
        const totalPages = Math.ceil(total / limitNum);
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = startIndex + limitNum;
        
        const paginatedProducts = products.slice(startIndex, endIndex);
        
        res.json({
            success: true,
            data: {
                products: paginatedProducts,
                pagination: {
                    currentPage: pageNum,
                    totalPages: totalPages,
                    totalItems: total,
                    itemsPerPage: limitNum,
                    hasNextPage: pageNum < totalPages,
                    hasPrevPage: pageNum > 1
                }
            }
        });
        
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching products',
            error: error.message
        });
    }
});

// ============================================
// GET PRODUCT CATEGORIES
// ============================================

app.get('/api/categories', (req, res) => {
    try {
        const products = readProducts();
        const categories = [...new Set(products.map(p => p.category))];
        res.json({
            success: true,
            data: categories
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching categories',
            error: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`🔍 Live Query Filter API running on http://localhost:${PORT}`);
    console.log(`🔍 GET /api/products?search=&category=&page=&limit=`);
    console.log(`📊 GET /api/categories`);
});