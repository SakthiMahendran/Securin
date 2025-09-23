// ===== API CONFIGURATION =====
const API_BASE_URL = 'http://localhost:8000';

// ===== GLOBAL STATE =====
let currentPage = 1;
let currentLimit = 12;
let currentSearchParams = {};
let totalRecipes = 0;
let categories = [];
let appStats = null;

// ===== DOM ELEMENTS =====
const elements = {
    // Loading screen
    loadingScreen: document.getElementById('loadingScreen'),
    
    // Search form elements
    searchQuery: document.getElementById('searchQuery'),
    categoryFilter: document.getElementById('categoryFilter'),
    ratingFilter: document.getElementById('ratingFilter'),
    timeFilter: document.getElementById('timeFilter'),
    caloriesFilter: document.getElementById('caloriesFilter'),
    resultsPerPage: document.getElementById('resultsPerPage'),
    searchBtn: document.getElementById('searchBtn'),
    clearBtn: document.getElementById('clearBtn'),
    showAllBtn: document.getElementById('showAllBtn'),
    
    // Results elements
    loadingIndicator: document.getElementById('loadingIndicator'),
    resultsSection: document.getElementById('resultsSection'),
    noResults: document.getElementById('noResults'),
    resultsTitle: document.getElementById('resultsTitle'),
    resultsCount: document.getElementById('resultsCount'),
    searchTime: document.getElementById('searchTime'),
    recipeGrid: document.getElementById('recipeGrid'),
    paginationTop: document.getElementById('paginationTop'),
    paginationBottom: document.getElementById('paginationBottom'),
    
    // Categories
    categoriesGrid: document.getElementById('categoriesGrid'),
    
    // Modal elements
    recipeModal: document.getElementById('recipeModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalRating: document.getElementById('modalRating'),
    modalTime: document.getElementById('modalTime'),
    modalServes: document.getElementById('modalServes'),
    modalCategory: document.getElementById('modalCategory'),
    modalDescription: document.getElementById('modalDescription'),
    modalPrepTime: document.getElementById('modalPrepTime'),
    modalCookTime: document.getElementById('modalCookTime'),
    modalTotalTime: document.getElementById('modalTotalTime'),
    nutritionGrid: document.getElementById('nutritionGrid'),
    closeModal: document.getElementById('closeModal'),
    
    // Stats
    totalRecipesElement: document.getElementById('totalRecipes'),
    avgRatingElement: document.getElementById('avgRating'),
    
    // Footer
    footerCategories: document.getElementById('footerCategories')
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    try {
        // Show loading screen
        showLoadingScreen();
        
        // Initialize event listeners
        initializeEventListeners();
        
        // Load app statistics and categories
        await loadAppStats();
        await loadCategories();
        
        // Load initial recipes
        await loadInitialRecipes();
        
        // Hide loading screen
        hideLoadingScreen();
        
    } catch (error) {
        console.error('Error initializing app:', error);
        hideLoadingScreen();
        showError('Failed to initialize application. Please refresh the page.');
    }
}

function showLoadingScreen() {
    if (elements.loadingScreen) {
        elements.loadingScreen.classList.remove('hidden');
    }
}

function hideLoadingScreen() {
    if (elements.loadingScreen) {
        setTimeout(() => {
            elements.loadingScreen.classList.add('hidden');
        }, 1500); // Show loading screen for at least 1.5 seconds for better UX
    }
}

// ===== EVENT LISTENERS =====
function initializeEventListeners() {
    // Search functionality
    if (elements.searchBtn) {
        elements.searchBtn.addEventListener('click', performSearch);
    }
    
    if (elements.clearBtn) {
        elements.clearBtn.addEventListener('click', clearFilters);
    }
    
    if (elements.showAllBtn) {
        elements.showAllBtn.addEventListener('click', showAllRecipes);
    }
    
    // Enter key search
    if (elements.searchQuery) {
        elements.searchQuery.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
    
    // Results per page change
    if (elements.resultsPerPage) {
        elements.resultsPerPage.addEventListener('change', function() {
            currentLimit = parseInt(this.value);
            if (Object.keys(currentSearchParams).length > 0) {
                performSearch();
            } else {
                loadInitialRecipes();
            }
        });
    }
    
    // Modal functionality
    if (elements.closeModal) {
        elements.closeModal.addEventListener('click', closeModal);
    }
    
    if (elements.recipeModal) {
        elements.recipeModal.addEventListener('click', function(e) {
            if (e.target === this || e.target.classList.contains('modal-overlay')) {
                closeModal();
            }
        });
    }
    
    // Escape key to close modal
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && elements.recipeModal && elements.recipeModal.style.display === 'flex') {
            closeModal();
        }
    });
    
    // Smooth scrolling for navigation
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// ===== API FUNCTIONS =====
async function loadAppStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/stats`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        appStats = await response.json();
        
        // Update header stats
        if (elements.totalRecipesElement) {
            elements.totalRecipesElement.textContent = appStats.total_recipes.toLocaleString();
        }
        if (elements.avgRatingElement) {
            elements.avgRatingElement.textContent = appStats.avg_rating.toFixed(1);
        }
        
        return appStats;
    } catch (error) {
        console.error('Error loading app stats:', error);
        throw error;
    }
}

async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/categories`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        categories = await response.json();
        
        // Populate category filter dropdown
        populateCategoryFilter();
        
        // Display categories grid
        displayCategoriesGrid();
        
        // Populate footer categories
        populateFooterCategories();
        
        return categories;
    } catch (error) {
        console.error('Error loading categories:', error);
        throw error;
    }
}

function populateCategoryFilter() {
    if (!elements.categoryFilter) return;
    
    // Clear existing options except "All Categories"
    elements.categoryFilter.innerHTML = '<option value="">All Categories</option>';
    
    // Add category options
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.name;
        option.textContent = `${category.name} (${category.count.toLocaleString()})`;
        elements.categoryFilter.appendChild(option);
    });
}

function displayCategoriesGrid() {
    if (!elements.categoriesGrid) return;
    
    elements.categoriesGrid.innerHTML = '';
    
    // Category icons mapping
    const categoryIcons = {
        'Breakfast & Brunch': 'fas fa-coffee',
        'Beverages': 'fas fa-glass-cheers',
        'Desserts': 'fas fa-birthday-cake',
        'Breads & Baking': 'fas fa-bread-slice',
        'Vegetables & Sides': 'fas fa-carrot',
        'Main Dishes': 'fas fa-utensils',
        'Appetizers': 'fas fa-cheese',
        'Holiday & Special Occasions': 'fas fa-gift',
        'Other': 'fas fa-ellipsis-h'
    };
    
    categories.forEach((category, index) => {
        const categoryCard = document.createElement('div');
        categoryCard.className = 'category-card';
        categoryCard.style.animationDelay = `${index * 0.1}s`;
        
        const icon = categoryIcons[category.name] || 'fas fa-utensils';
        
        categoryCard.innerHTML = `
            <div class="category-icon">
                <i class="${icon}"></i>
            </div>
            <div class="category-name">${category.name}</div>
            <div class="category-count">${category.count.toLocaleString()} recipes</div>
        `;
        
        categoryCard.addEventListener('click', () => {
            filterByCategory(category.name);
        });
        
        elements.categoriesGrid.appendChild(categoryCard);
    });
}

function populateFooterCategories() {
    if (!elements.footerCategories) return;
    
    elements.footerCategories.innerHTML = '';
    
    // Show top 5 categories in footer
    categories.slice(0, 5).forEach(category => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#';
        a.textContent = category.name;
        a.addEventListener('click', (e) => {
            e.preventDefault();
            filterByCategory(category.name);
        });
        li.appendChild(a);
        elements.footerCategories.appendChild(li);
    });
}

// ===== RECIPE LOADING FUNCTIONS =====
async function loadInitialRecipes() {
    try {
        showLoading();
        const startTime = performance.now();
        
        const response = await fetch(`${API_BASE_URL}/api/recipes?page=${currentPage}&limit=${currentLimit}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        const endTime = performance.now();
        const searchTime = ((endTime - startTime) / 1000).toFixed(3);
        
        hideLoading();
        displayResults(data, searchTime, 'Featured Recipes');
        
    } catch (error) {
        console.error('Error loading initial recipes:', error);
        hideLoading();
        showError('Failed to load recipes. Please make sure the API server is running.');
    }
}

async function performSearch() {
    const searchParams = buildSearchParams();
    currentSearchParams = searchParams;
    currentPage = 1;
    
    try {
        showLoading();
        const startTime = performance.now();
        
        let url;
        const params = new URLSearchParams();
        
        // Add search parameters
        if (searchParams.q) params.append('q', searchParams.q);
        if (searchParams.category) params.append('category', searchParams.category);
        if (searchParams.rating) params.append('rating', searchParams.rating);
        if (searchParams.max_time) params.append('max_time', searchParams.max_time);
        if (searchParams.max_calories) params.append('max_calories', searchParams.max_calories);
        params.append('limit', currentLimit);
        
        url = `${API_BASE_URL}/api/recipes/search?${params.toString()}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        const endTime = performance.now();
        const searchTime = ((endTime - startTime) / 1000).toFixed(3);
        
        hideLoading();
        
        if (data.data && data.data.length > 0) {
            displaySearchResults(data, searchTime);
        } else {
            showNoResults();
        }
        
    } catch (error) {
        console.error('Error performing search:', error);
        hideLoading();
        showError('Search failed. Please try again.');
    }
}

function buildSearchParams() {
    const params = {};
    
    if (elements.searchQuery && elements.searchQuery.value.trim()) {
        params.q = elements.searchQuery.value.trim();
    }
    
    if (elements.categoryFilter && elements.categoryFilter.value) {
        params.category = elements.categoryFilter.value;
    }
    
    if (elements.ratingFilter && elements.ratingFilter.value) {
        params.rating = elements.ratingFilter.value;
    }
    
    if (elements.timeFilter && elements.timeFilter.value) {
        params.max_time = parseInt(elements.timeFilter.value);
    }
    
    if (elements.caloriesFilter && elements.caloriesFilter.value) {
        params.max_calories = parseInt(elements.caloriesFilter.value);
    }
    
    return params;
}

// ===== DISPLAY FUNCTIONS =====
function displayResults(data, searchTime, title = 'Search Results') {
    if (!elements.resultsTitle || !elements.resultsCount || !elements.searchTime) return;
    
    elements.resultsTitle.textContent = title;
    elements.resultsCount.textContent = `${data.total.toLocaleString()} recipes found`;
    elements.searchTime.textContent = `(${searchTime}s)`;
    
    totalRecipes = data.total;
    displayRecipeGrid(data.data);
    displayPagination(data.page, data.limit, data.total);
    
    if (elements.resultsSection) {
        elements.resultsSection.style.display = 'block';
    }
    if (elements.noResults) {
        elements.noResults.style.display = 'none';
    }
    
    // Scroll to results
    scrollToResults();
}

function displaySearchResults(data, searchTime) {
    if (!elements.resultsTitle || !elements.resultsCount || !elements.searchTime) return;
    
    elements.resultsTitle.textContent = 'Search Results';
    elements.resultsCount.textContent = `${data.data.length.toLocaleString()} recipes found`;
    elements.searchTime.textContent = `(${searchTime}s)`;
    
    displayRecipeGrid(data.data);
    
    // Hide pagination for search results
    if (elements.paginationTop) elements.paginationTop.innerHTML = '';
    if (elements.paginationBottom) elements.paginationBottom.innerHTML = '';
    
    if (elements.resultsSection) {
        elements.resultsSection.style.display = 'block';
    }
    if (elements.noResults) {
        elements.noResults.style.display = 'none';
    }
    
    // Scroll to results
    scrollToResults();
}

function displayRecipeGrid(recipes) {
    if (!elements.recipeGrid) return;
    
    elements.recipeGrid.innerHTML = '';
    
    recipes.forEach((recipe, index) => {
        const recipeCard = createRecipeCard(recipe, index);
        elements.recipeGrid.appendChild(recipeCard);
    });
}

function createRecipeCard(recipe, index) {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.style.animationDelay = `${(index % 12) * 0.1}s`;
    
    const rating = recipe.rating ? recipe.rating.toFixed(1) : 'N/A';
    const totalTime = recipe.total_time ? `${recipe.total_time} min` : 'N/A';
    const serves = recipe.serves || 'N/A';
    const category = recipe.cuisine || 'Unknown';
    const description = recipe.description || 'No description available.';
    
    // Get calories from nutrients
    let calories = 'N/A';
    if (recipe.nutrients && recipe.nutrients.calories) {
        const match = recipe.nutrients.calories.match(/(\d+(?:\.\d+)?)/);
        if (match) {
            calories = `${match[1]} kcal`;
        }
    }
    
    card.innerHTML = `
        <div class="recipe-content">
            <div class="recipe-title">${recipe.title}</div>
            <div class="recipe-meta">
                <div class="meta-item">
                    <i class="fas fa-star"></i>
                    <span>${rating}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-clock"></i>
                    <span>${totalTime}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-users"></i>
                    <span>${serves}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-tags"></i>
                    <span>${category}</span>
                </div>
            </div>
            <div class="recipe-description">${description}</div>
            <div class="recipe-rating">
                <div class="stars">${generateStars(recipe.rating)}</div>
                <div class="meta-item">
                    <i class="fas fa-fire"></i>
                    <span>${calories}</span>
                </div>
            </div>
        </div>
    `;
    
    card.addEventListener('click', () => openRecipeModal(recipe));
    
    return card;
}

function generateStars(rating) {
    if (!rating) return '<span class="star empty">☆☆☆☆☆</span>';
    
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    let stars = '';
    
    // Full stars
    for (let i = 0; i < fullStars; i++) {
        stars += '<span class="star">★</span>';
    }
    
    // Half star
    if (hasHalfStar) {
        stars += '<span class="star">★</span>';
    }
    
    // Empty stars
    for (let i = 0; i < emptyStars; i++) {
        stars += '<span class="star empty">☆</span>';
    }
    
    return stars;
}

// ===== PAGINATION =====
function displayPagination(page, limit, total) {
    const totalPages = Math.ceil(total / limit);
    
    if (totalPages <= 1) {
        if (elements.paginationTop) elements.paginationTop.innerHTML = '';
        if (elements.paginationBottom) elements.paginationBottom.innerHTML = '';
        return;
    }
    
    const paginationHTML = createPaginationHTML(page, totalPages, total);
    if (elements.paginationTop) elements.paginationTop.innerHTML = paginationHTML;
    if (elements.paginationBottom) elements.paginationBottom.innerHTML = paginationHTML;
    
    // Add event listeners to pagination buttons
    addPaginationEventListeners();
}

function createPaginationHTML(currentPage, totalPages, total) {
    let html = '<div class="pagination">';
    
    // Previous button
    html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} data-page="${currentPage - 1}">
        <i class="fas fa-chevron-left"></i>
    </button>`;
    
    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    if (startPage > 1) {
        html += `<button class="page-btn" data-page="1">1</button>`;
        if (startPage > 2) {
            html += `<span class="page-btn" style="border: none; cursor: default;">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            html += `<span class="page-btn" style="border: none; cursor: default;">...</span>`;
        }
        html += `<button class="page-btn" data-page="${totalPages}">${totalPages}</button>`;
    }
    
    // Next button
    html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} data-page="${currentPage + 1}">
        <i class="fas fa-chevron-right"></i>
    </button>`;
    
    html += '</div>';
    
    // Page info
    const startItem = (currentPage - 1) * currentLimit + 1;
    const endItem = Math.min(currentPage * currentLimit, total);
    html += `<div class="page-info">Showing ${startItem.toLocaleString()}-${endItem.toLocaleString()} of ${total.toLocaleString()} recipes</div>`;
    
    return html;
}

function addPaginationEventListeners() {
    document.querySelectorAll('.page-btn[data-page]').forEach(btn => {
        btn.addEventListener('click', function() {
            const page = parseInt(this.dataset.page);
            if (page && page !== currentPage) {
                currentPage = page;
                loadPage(page);
            }
        });
    });
}

async function loadPage(page) {
    try {
        showLoading();
        const startTime = performance.now();
        
        const response = await fetch(`${API_BASE_URL}/api/recipes?page=${page}&limit=${currentLimit}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        const endTime = performance.now();
        const searchTime = ((endTime - startTime) / 1000).toFixed(3);
        
        hideLoading();
        displayResults(data, searchTime, 'Featured Recipes');
        
        // Scroll to top of results
        scrollToResults();
        
    } catch (error) {
        console.error('Error loading page:', error);
        hideLoading();
        showError('Failed to load page. Please try again.');
    }
}

// ===== MODAL FUNCTIONS =====
function openRecipeModal(recipe) {
    if (!elements.recipeModal) return;
    
    // Populate modal content
    if (elements.modalTitle) elements.modalTitle.textContent = recipe.title;
    if (elements.modalRating) elements.modalRating.textContent = recipe.rating ? `${recipe.rating.toFixed(1)} stars` : 'No rating';
    if (elements.modalTime) elements.modalTime.textContent = recipe.total_time ? `${recipe.total_time} minutes` : 'Time not specified';
    if (elements.modalServes) elements.modalServes.textContent = recipe.serves || 'Servings not specified';
    if (elements.modalCategory) elements.modalCategory.textContent = recipe.cuisine || 'Category not specified';
    if (elements.modalDescription) elements.modalDescription.textContent = recipe.description || 'No description available.';
    
    // Time breakdown
    if (recipe.prep_time || recipe.cook_time || recipe.total_time) {
        if (elements.modalPrepTime) elements.modalPrepTime.textContent = recipe.prep_time ? `${recipe.prep_time} min` : 'N/A';
        if (elements.modalCookTime) elements.modalCookTime.textContent = recipe.cook_time ? `${recipe.cook_time} min` : 'N/A';
        if (elements.modalTotalTime) elements.modalTotalTime.textContent = recipe.total_time ? `${recipe.total_time} min` : 'N/A';
        
        const modalTimes = document.getElementById('modalTimes');
        if (modalTimes) modalTimes.style.display = 'block';
    } else {
        const modalTimes = document.getElementById('modalTimes');
        if (modalTimes) modalTimes.style.display = 'none';
    }
    
    // Nutrition info
    if (recipe.nutrients && Object.keys(recipe.nutrients).length > 0) {
        displayNutritionInfo(recipe.nutrients);
        const modalNutrition = document.getElementById('modalNutrition');
        if (modalNutrition) modalNutrition.style.display = 'block';
    } else {
        const modalNutrition = document.getElementById('modalNutrition');
        if (modalNutrition) modalNutrition.style.display = 'none';
    }
    
    // Show modal
    elements.recipeModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function displayNutritionInfo(nutrients) {
    if (!elements.nutritionGrid) return;
    
    elements.nutritionGrid.innerHTML = '';
    
    const nutritionOrder = [
        'calories', 'carbohydrateContent', 'proteinContent', 'fatContent',
        'saturatedFatContent', 'unsaturatedFatContent', 'cholesterolContent',
        'sodiumContent', 'fiberContent', 'sugarContent'
    ];
    
    nutritionOrder.forEach(key => {
        if (nutrients[key]) {
            const item = document.createElement('div');
            item.className = 'nutrition-item';
            
            const label = key.replace('Content', '').replace(/([A-Z])/g, ' $1').toLowerCase();
            const capitalizedLabel = label.charAt(0).toUpperCase() + label.slice(1);
            
            item.innerHTML = `
                <div class="nutrition-label">${capitalizedLabel}</div>
                <div class="nutrition-value">${nutrients[key]}</div>
            `;
            
            elements.nutritionGrid.appendChild(item);
        }
    });
}

function closeModal() {
    if (!elements.recipeModal) return;
    
    elements.recipeModal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// ===== UTILITY FUNCTIONS =====
function showLoading() {
    if (elements.loadingIndicator) {
        elements.loadingIndicator.style.display = 'block';
    }
    if (elements.resultsSection) {
        elements.resultsSection.style.display = 'none';
    }
    if (elements.noResults) {
        elements.noResults.style.display = 'none';
    }
}

function hideLoading() {
    if (elements.loadingIndicator) {
        elements.loadingIndicator.style.display = 'none';
    }
}

function showNoResults() {
    if (elements.resultsSection) {
        elements.resultsSection.style.display = 'none';
    }
    if (elements.noResults) {
        elements.noResults.style.display = 'block';
    }
}

function showError(message) {
    if (elements.resultsSection) {
        elements.resultsSection.style.display = 'none';
    }
    if (elements.noResults) {
        elements.noResults.style.display = 'block';
        
        const noResultsContent = elements.noResults.querySelector('.no-results-content');
        if (noResultsContent) {
            noResultsContent.innerHTML = `
                <div class="no-results-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3>Error</h3>
                <p>${message}</p>
                <button type="button" id="retryBtn" class="btn btn-primary">
                    <i class="fas fa-redo"></i>
                    Try Again
                </button>
            `;
            
            const retryBtn = document.getElementById('retryBtn');
            if (retryBtn) {
                retryBtn.addEventListener('click', loadInitialRecipes);
            }
        }
    }
}

function clearFilters() {
    if (elements.searchQuery) elements.searchQuery.value = '';
    if (elements.categoryFilter) elements.categoryFilter.value = '';
    if (elements.ratingFilter) elements.ratingFilter.value = '';
    if (elements.timeFilter) elements.timeFilter.value = '';
    if (elements.caloriesFilter) elements.caloriesFilter.value = '';
    
    currentSearchParams = {};
    currentPage = 1;
    
    loadInitialRecipes();
}

function showAllRecipes() {
    clearFilters();
}

function filterByCategory(categoryName) {
    if (elements.categoryFilter) {
        elements.categoryFilter.value = categoryName;
    }
    
    // Scroll to search section
    const searchSection = document.getElementById('recipes');
    if (searchSection) {
        searchSection.scrollIntoView({ behavior: 'smooth' });
    }
    
    // Perform search after a short delay to allow scroll
    setTimeout(() => {
        performSearch();
    }, 500);
}

function scrollToResults() {
    if (elements.resultsSection) {
        elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function scrollToSearch() {
    const searchSection = document.getElementById('recipes');
    if (searchSection) {
        searchSection.scrollIntoView({ behavior: 'smooth' });
    }
}

async function showRandomRecipe() {
    try {
        // Get a random recipe by searching with no filters and random page
        const totalPages = Math.ceil(appStats?.total_recipes / 12) || 100;
        const randomPage = Math.floor(Math.random() * Math.min(totalPages, 50)) + 1; // Limit to first 50 pages for performance
        
        const response = await fetch(`${API_BASE_URL}/api/recipes?page=${randomPage}&limit=1`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        if (data.data && data.data.length > 0) {
            openRecipeModal(data.data[0]);
        }
    } catch (error) {
        console.error('Error showing random recipe:', error);
        showError('Failed to load random recipe. Please try again.');
    }
}

// ===== PERFORMANCE MONITORING =====
let performanceMetrics = {
    searchTimes: [],
    averageSearchTime: 0
};

function trackSearchPerformance(searchTime) {
    performanceMetrics.searchTimes.push(parseFloat(searchTime));
    
    if (performanceMetrics.searchTimes.length > 10) {
        performanceMetrics.searchTimes.shift();
    }
    
    performanceMetrics.averageSearchTime = 
        performanceMetrics.searchTimes.reduce((a, b) => a + b, 0) / 
        performanceMetrics.searchTimes.length;
    
    console.log(`Search completed in ${searchTime}s (avg: ${performanceMetrics.averageSearchTime.toFixed(3)}s)`);
}

// ===== ERROR HANDLING =====
window.addEventListener('unhandledrejection', function(event) {
    console.error('Unhandled promise rejection:', event.reason);
    showError('An unexpected error occurred. Please refresh the page and try again.');
});

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + K to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (elements.searchQuery) {
            elements.searchQuery.focus();
        }
    }
    
    // Ctrl/Cmd + Enter to search
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        performSearch();
    }
});

// ===== EXPORT FOR TESTING =====
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        buildSearchParams,
        generateStars,
        trackSearchPerformance
    };
}
