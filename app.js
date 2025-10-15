/**
 * Recipe Finder - Main JavaScript File
 * 
 * This file handles:
 * - TheMealDB API integration
 * - Search functionality with AJAX
 * - Local storage for last search
 * - Bootstrap modal handling
 * - Recipe card generation
 * - Loading states and error handling
 */

/* ==========================================================================
   Global Variables and Configuration
   ========================================================================== */

// TheMealDB API endpoints
const API = {
    search: 'https://www.themealdb.com/api/json/v1/1/search.php?s=',
    searchByIngredient: 'https://www.themealdb.com/api/json/v1/1/filter.php?i=',
    getById: 'https://www.themealdb.com/api/json/v1/1/lookup.php?i=',
    getByCategory: 'https://www.themealdb.com/api/json/v1/1/filter.php?c=',
    random: 'https://www.themealdb.com/api/json/v1/1/random.php'
};

// Global variables
let currentSearchTerm = '';
let searchTimeout;
let recipes = [];

/* ==========================================================================
   Document Ready - Initialize Application
   ========================================================================== */

$(document).ready(function() {
    console.log('Recipe Finder App initialized');
    
    // Initialize event listeners
    initializeEventListeners();
    
    // Load last search from localStorage or load random recipes
    const lastSearch = localStorage.getItem('lastSearch');
    if (lastSearch) {
        loadLastSearch();
    } else {
        // Load multiple random recipes on first visit
        loadRandomRecipes();
    }
    
    // Hide loading overlay initially
    hideLoading();
    
    // Add smooth scrolling to navigation links
    initializeSmoothScrolling();
});

/* ==========================================================================
   Event Listeners Setup
   ========================================================================== */

/**
 * Initialize all event listeners for the application
 */
function initializeEventListeners() {
    // Search functionality
    $('#searchBtn').on('click', performSearch);
    $('#searchInput').on('keypress', handleSearchKeypress);
    $('#searchInput').on('input', handleSearchInput);
    
    // Quick tag clicks
    $('.quick-tag').on('click', handleQuickTagClick);
    
    // Recipe card clicks (delegated event for dynamically created elements)
    $(document).on('click', '.view-recipe-btn', handleViewRecipeClick);
    
    // Modal events
    $('#recipeModal').on('show.bs.modal', handleModalShow);
    $('#recipeModal').on('hidden.bs.modal', handleModalHidden);
    
    // View full recipe button
    $('#viewFullRecipeBtn').on('click', handleViewFullRecipe);
    
    // Handle browser back/forward buttons
    $(window).on('popstate', handlePopState);
    
    // Handle window resize for responsive adjustments
    $(window).on('resize', debounce(handleWindowResize, 250));
    
    // Load more recipes button
    $('#loadMoreBtn').on('click', handleLoadMore);
    
    // Refresh recipes button
    $('#refreshRecipesBtn').on('click', handleRefreshRecipes);
}

/* ==========================================================================
   Search Functionality
   ========================================================================== */

/**
 * Handle search input keypress events
 */
function handleSearchKeypress(e) {
    if (e.which === 13) { // Enter key
        e.preventDefault();
        performSearch();
    }
}

/**
 * Handle search input changes for real-time suggestions
 */
function handleSearchInput() {
    const query = $(this).val().trim();
    
    // Clear previous timeout
    if (searchTimeout) {
        clearTimeout(searchTimeout);
    }
    
    // Set new timeout for search suggestions
    if (query.length > 2) {
        searchTimeout = setTimeout(() => {
            // You could implement search suggestions here
            // For now, we'll skip this feature to keep the API usage minimal
        }, 300);
    }
}

/**
 * Handle quick tag clicks
 */
function handleQuickTagClick(e) {
    e.preventDefault();
    const searchTerm = $(this).data('search');
    $('#searchInput').val(searchTerm);
    performSearch();
}

/**
 * Perform recipe search using TheMealDB API
 */
function performSearch() {
    const searchTerm = $('#searchInput').val().trim();
    
    if (!searchTerm) {
        showAlert('Please enter a search term', 'warning');
        return;
    }
    
    currentSearchTerm = searchTerm;
    
    // Save search term to localStorage
    localStorage.setItem('lastSearch', searchTerm);
    
    // Show loading state
    showLoading();
    
    // Clear previous results
    clearResults();
    
    // Perform AJAX request to TheMealDB API
    $.ajax({
        url: API.search + encodeURIComponent(searchTerm),
        method: 'GET',
        dataType: 'json',
        timeout: 10000,
        success: function(data) {
            handleSearchSuccess(data, searchTerm);
        },
        error: function(xhr, status, error) {
            handleSearchError(error, searchTerm);
        },
        complete: function() {
            hideLoading();
        }
    });
    
    // Update URL without page reload
    updateURL(searchTerm);
    
    // Scroll to results section
    scrollToResults();
}

/**
 * Handle successful search response
 */
function handleSearchSuccess(data, searchTerm) {
    console.log('Search successful:', data);
    
    if (data.meals && data.meals.length > 0) {
        recipes = data.meals;
        displayRecipes(recipes, searchTerm);
        updateSearchInfo(recipes.length, searchTerm);
        showSearchResultsSection(); // Use different function for search results
    } else {
        // Try searching by ingredient if no direct matches
        searchByIngredient(searchTerm);
    }
}

/**
 * Search by ingredient as fallback
 */
function searchByIngredient(ingredient) {
    $.ajax({
        url: API.searchByIngredient + encodeURIComponent(ingredient),
        method: 'GET',
        dataType: 'json',
        timeout: 10000,
        success: function(data) {
            if (data.meals && data.meals.length > 0) {
                recipes = data.meals;
                displayRecipes(recipes, ingredient, true);
                updateSearchInfo(recipes.length, ingredient, true);
                showSearchResultsSection(); // Use different function for search results
            } else {
                showNoResults();
            }
        },
        error: function() {
            showNoResults();
        }
    });
}

/**
 * Handle search error
 */
function handleSearchError(error, searchTerm) {
    console.error('Search error:', error);
    showAlert(`Failed to search for "${searchTerm}". Please check your internet connection and try again.`, 'danger');
    showNoResults();
}

/* ==========================================================================
   Recipe Display Functions
   ========================================================================== */

/**
 * Display recipes in the grid
 */
function displayRecipes(meals, searchTerm, isIngredientSearch = false) {
    const recipesGrid = $('#recipesGrid');
    recipesGrid.empty();
    
    meals.forEach((meal, index) => {
        const recipeCard = createRecipeCard(meal, index);
        recipesGrid.append(recipeCard);
    });
    
    // Trigger animation
    setTimeout(() => {
        $('.recipe-card').addClass('animate');
    }, 100);
}

/**
 * Create individual recipe card HTML
 */
function createRecipeCard(meal, index) {
    const truncatedInstructions = meal.strInstructions ? 
        meal.strInstructions.substring(0, 120) + '...' : 
        'Instructions not available';
    
    return `
        <div class="col-lg-4 col-md-6 col-sm-12 mb-4">
            <div class="card recipe-card h-100" data-meal-id="${meal.idMeal}" style="animation-delay: ${index * 0.1}s">
                <img src="${meal.strMealThumb}" 
                     class="card-img-top recipe-image" 
                     alt="${meal.strMeal}"
                     loading="lazy">
                <div class="card-body d-flex flex-column">
                    <div class="mb-2">
                        <span class="badge bg-primary recipe-category">
                            <i class="bi bi-tag-fill me-1"></i>${meal.strCategory || 'Unknown'}
                        </span>
                        ${meal.strArea ? `<span class="badge bg-secondary ms-2"><i class="bi bi-geo-alt-fill me-1"></i>${meal.strArea}</span>` : ''}
                    </div>
                    <h5 class="card-title recipe-title">${meal.strMeal}</h5>
                    <p class="card-text text-muted flex-grow-1">${truncatedInstructions}</p>
                    <div class="mt-auto">
                        <button class="btn btn-primary view-recipe-btn w-100" 
                                data-meal-id="${meal.idMeal}"
                                data-bs-toggle="modal" 
                                data-bs-target="#recipeModal">
                            <i class="bi bi-eye me-2"></i>View Recipe
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Update search information display
 */
function updateSearchInfo(count, searchTerm, isIngredientSearch = false) {
    $('#resultsCount').text(count);
    $('#searchTerm').text(searchTerm);
    
    const searchInfo = $('#searchInfo');
    if (isIngredientSearch) {
        searchInfo.html(`
            <span id="resultsCount">${count}</span> recipes found with ingredient 
            "<span id="searchTerm">${searchTerm}</span>"
        `);
    } else {
        searchInfo.html(`
            <span id="resultsCount">${count}</span> recipes found for 
            "<span id="searchTerm">${searchTerm}</span>"
        `);
    }
}

/**
 * Show results section and hide welcome message (for random recipes)
 */
function showResultsSection() {
    $('#welcomeMessage').hide();
    $('#noResults').hide();
    $('#resultsHeader').fadeIn();
    $('#loadMoreSection').fadeIn();
    $('#refreshRecipesBtn').show();
}

/**
 * Show search results section without load more button
 */
function showSearchResultsSection() {
    $('#welcomeMessage').hide();
    $('#noResults').hide();
    $('#loadMoreSection').hide();
    $('#refreshRecipesBtn').hide();
    $('#resultsHeader').fadeIn();
}

/**
 * Show no results message
 */
function showNoResults() {
    $('#welcomeMessage').hide();
    $('#resultsHeader').hide();
    $('#recipesGrid').empty();
    $('#noResults').fadeIn();
}

/**
 * Clear all results and show welcome message
 */
function clearResults() {
    $('#recipesGrid').empty();
    $('#resultsHeader').hide();
    $('#noResults').hide();
    $('#loadMoreSection').hide();
    $('#refreshRecipesBtn').hide();
}

/**
 * Clear search and return to welcome state
 */
function clearSearch() {
    $('#searchInput').val('');
    localStorage.removeItem('lastSearch');
    clearResults();
    $('#welcomeMessage').fadeIn();
    currentSearchTerm = '';
    
    // Update URL
    window.history.pushState({}, '', window.location.pathname);
}

/* ==========================================================================
   Modal Functionality
   ========================================================================== */

/**
 * Handle recipe view button clicks
 */
function handleViewRecipeClick(e) {
    e.preventDefault();
    const mealId = $(this).data('meal-id');
    loadRecipeDetails(mealId);
}

/**
 * Handle modal show event
 */
function handleModalShow(e) {
    // Add any modal initialization logic here
    console.log('Modal opened');
}

/**
 * Handle modal hidden event
 */
function handleModalHidden(e) {
    // Clear modal content when closed
    $('#recipeModalBody').empty();
    $('#viewFullRecipeBtn').off('click');
}

/**
 * Load recipe details into modal
 */
function loadRecipeDetails(mealId) {
    const modalBody = $('#recipeModalBody');
    
    // Show loading in modal
    modalBody.html(`
        <div class="text-center py-4">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-2">Loading recipe details...</p>
        </div>
    `);
    
    // Fetch recipe details
    $.ajax({
        url: API.getById + mealId,
        method: 'GET',
        dataType: 'json',
        timeout: 10000,
        success: function(data) {
            if (data.meals && data.meals.length > 0) {
                const meal = data.meals[0];
                displayRecipeInModal(meal);
                setupViewFullRecipeButton(meal);
            } else {
                showModalError('Recipe details not found');
            }
        },
        error: function(xhr, status, error) {
            console.error('Error loading recipe details:', error);
            showModalError('Failed to load recipe details');
        }
    });
}

/**
 * Display recipe details in modal
 */
function displayRecipeInModal(meal) {
    const ingredients = extractIngredients(meal);
    const youtubeId = extractYouTubeId(meal.strYoutube);
    
    const modalContent = `
        <div class="row">
            <div class="col-md-6 mb-3">
                <img src="${meal.strMealThumb}" 
                     class="recipe-modal-image" 
                     alt="${meal.strMeal}">
            </div>
            <div class="col-md-6 mb-3">
                <h4 class="fw-bold mb-3">${meal.strMeal}</h4>
                <div class="mb-3">
                    <span class="badge bg-primary me-2">
                        <i class="bi bi-tag-fill me-1"></i>${meal.strCategory}
                    </span>
                    ${meal.strArea ? `<span class="badge bg-secondary me-2"><i class="bi bi-geo-alt-fill me-1"></i>${meal.strArea}</span>` : ''}
                </div>
                <div class="mb-3">
                    <h6 class="fw-bold">
                        <i class="bi bi-list-ul me-2"></i>Ingredients (${ingredients.length})
                    </h6>
                    <ul class="ingredients-list">
                        ${ingredients.map(ingredient => 
                            `<li>${ingredient.measure} ${ingredient.name}</li>`
                        ).join('')}
                    </ul>
                </div>
            </div>
        </div>
        <div class="row">
            <div class="col-12 mb-3">
                <h6 class="fw-bold">
                    <i class="bi bi-card-text me-2"></i>Instructions
                </h6>
                <div class="instructions-text">${formatInstructions(meal.strInstructions)}</div>
            </div>
        </div>
        ${youtubeId ? `
        <div class="row">
            <div class="col-12">
                <h6 class="fw-bold mb-3">
                    <i class="bi bi-play-circle me-2"></i>Video Tutorial
                </h6>
                <div class="ratio ratio-16x9 youtube-embed">
                    <iframe src="https://www.youtube.com/embed/${youtubeId}" 
                            title="Recipe Video" 
                            allowfullscreen></iframe>
                </div>
            </div>
        </div>
        ` : ''}
    `;
    
    $('#recipeModalBody').html(modalContent);
    $('#recipeModalLabel').text(meal.strMeal);
}

/**
 * Setup view full recipe button
 */
function setupViewFullRecipeButton(meal) {
    $('#viewFullRecipeBtn').off('click').on('click', function() {
        window.open(`recipe-details.html?id=${meal.idMeal}`, '_blank');
    });
}

/**
 * Show error in modal
 */
function showModalError(message) {
    $('#recipeModalBody').html(`
        <div class="text-center py-4">
            <i class="bi bi-exclamation-triangle text-warning display-4 mb-3"></i>
            <h5>Error</h5>
            <p>${message}</p>
        </div>
    `);
}

/**
 * Handle view full recipe button click
 */
function handleViewFullRecipe() {
    // This function is set up dynamically in setupViewFullRecipeButton
}

/* ==========================================================================
   Utility Functions
   ========================================================================== */

/**
 * Extract ingredients from meal object
 */
function extractIngredients(meal) {
    const ingredients = [];
    
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        
        if (ingredient && ingredient.trim()) {
            ingredients.push({
                name: ingredient.trim(),
                measure: measure ? measure.trim() : ''
            });
        }
    }
    
    return ingredients;
}

/**
 * Extract YouTube video ID from URL
 */
function extractYouTubeId(url) {
    if (!url) return null;
    
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    
    return (match && match[2].length === 11) ? match[2] : null;
}

/**
 * Format instructions text
 */
function formatInstructions(instructions) {
    if (!instructions) return 'Instructions not available';
    
    // Split by periods and create paragraphs
    return instructions
        .split('.')
        .filter(sentence => sentence.trim().length > 0)
        .map(sentence => `<p>${sentence.trim()}.</p>`)
        .join('');
}

/**
 * Show loading overlay
 */
function showLoading() {
    $('#loadingOverlay').fadeIn(300);
}

/**
 * Hide loading overlay
 */
function hideLoading() {
    $('#loadingOverlay').fadeOut(300);
}

/**
 * Show alert message
 */
function showAlert(message, type = 'info') {
    // Remove existing alerts
    $('.alert-custom').remove();
    
    const alertHtml = `
        <div class="alert alert-${type} alert-custom alert-dismissible fade show" role="alert">
            <i class="bi bi-info-circle me-2"></i>${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    // Insert alert at the top of the recipes section
    $('#recipes .container').prepend(alertHtml);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        $('.alert-custom').fadeOut();
    }, 5000);
}

/**
 * Load last search from localStorage
 */
function loadLastSearch() {
    const lastSearch = localStorage.getItem('lastSearch');
    
    if (lastSearch) {
        $('#searchInput').val(lastSearch);
        // Auto-search after a short delay
        setTimeout(() => {
            performSearch();
        }, 500);
    }
}

/**
 * Load multiple random recipes for initial page display
 */
function loadRandomRecipes() {
    showLoading();
    
    // Array to store all random recipes
    let randomRecipes = [];
    let completedRequests = 0;
    const totalRequests = 12; // Load 12 random recipes
    
    // Function to handle each random recipe response
    function handleRandomRecipe(data) {
        completedRequests++;
        
        if (data.meals && data.meals.length > 0) {
            randomRecipes.push(data.meals[0]);
        }
        
        // When all requests are complete, display the recipes
        if (completedRequests === totalRequests) {
            if (randomRecipes.length > 0) {
                recipes = randomRecipes;
                displayRecipes(randomRecipes, 'Featured Recipes');
                updateRandomRecipesInfo(randomRecipes.length);
                showResultsSection();
            } else {
                showWelcomeMessage();
            }
            hideLoading();
        }
    }
    
    // Make multiple AJAX requests for random recipes
    for (let i = 0; i < totalRequests; i++) {
        $.ajax({
            url: API.random,
            method: 'GET',
            dataType: 'json',
            timeout: 10000,
            success: handleRandomRecipe,
            error: function() {
                completedRequests++;
                if (completedRequests === totalRequests) {
                    if (randomRecipes.length > 0) {
                        recipes = randomRecipes;
                        displayRecipes(randomRecipes, 'Featured Recipes');
                        updateRandomRecipesInfo(randomRecipes.length);
                        showResultsSection();
                    } else {
                        showWelcomeMessage();
                    }
                    hideLoading();
                }
            }
        });
    }
}

/**
 * Update search info for random recipes
 */
function updateRandomRecipesInfo(count) {
    $('#resultsHeader h2').html('<i class="bi bi-stars me-2"></i>Featured Recipes');
    $('#searchInfo').html(`
        <i class="bi bi-shuffle me-2"></i>
        Discover <span class="fw-bold">${count}</span> amazing recipes from around the world
    `).removeClass('alert-info').addClass('alert-success');
}

/**
 * Show welcome message (fallback)
 */
function showWelcomeMessage() {
    $('#welcomeMessage').fadeIn();
    $('#resultsHeader').hide();
    $('#noResults').hide();
}

/**
 * Handle load more recipes button click
 */
function handleLoadMore() {
    const loadBtn = $('#loadMoreBtn');
    const originalText = loadBtn.html();
    
    // Change button to loading state
    loadBtn.html('<span class="spinner-border spinner-border-sm me-2" role="status"></span>Loading...');
    loadBtn.prop('disabled', true);
    
    // Load more random recipes
    let newRecipes = [];
    let completedRequests = 0;
    const totalRequests = 6; // Load 6 more recipes
    
    function handleNewRandomRecipe(data) {
        completedRequests++;
        
        if (data.meals && data.meals.length > 0) {
            newRecipes.push(data.meals[0]);
        }
        
        if (completedRequests === totalRequests) {
            if (newRecipes.length > 0) {
                // Add new recipes to existing ones
                recipes = recipes.concat(newRecipes);
                
                // Append new recipe cards
                const recipesGrid = $('#recipesGrid');
                newRecipes.forEach((meal, index) => {
                    const recipeCard = createRecipeCard(meal, recipes.length - newRecipes.length + index);
                    recipesGrid.append(recipeCard);
                });
                
                // Update count
                $('#resultsCount').text(recipes.length);
                
                // Animate new cards
                setTimeout(() => {
                    $('.recipe-card').addClass('animate');
                }, 100);
            }
            
            // Reset button
            loadBtn.html(originalText);
            loadBtn.prop('disabled', false);
        }
    }
    
    // Make multiple AJAX requests for more random recipes
    for (let i = 0; i < totalRequests; i++) {
        $.ajax({
            url: API.random,
            method: 'GET',
            dataType: 'json',
            timeout: 10000,
            success: handleNewRandomRecipe,
            error: function() {
                completedRequests++;
                if (completedRequests === totalRequests) {
                    // Reset button even on error
                    loadBtn.html(originalText);
                    loadBtn.prop('disabled', false);
                }
            }
        });
    }
}

/**
 * Update browser URL without reload
 */
function updateURL(searchTerm) {
    const newURL = `${window.location.pathname}?search=${encodeURIComponent(searchTerm)}`;
    window.history.pushState({ search: searchTerm }, '', newURL);
}

/**
 * Handle browser back/forward buttons
 */
function handlePopState(event) {
    const urlParams = new URLSearchParams(window.location.search);
    const searchTerm = urlParams.get('search');
    
    if (searchTerm) {
        $('#searchInput').val(searchTerm);
        performSearch();
    } else {
        clearSearch();
    }
}

/**
 * Scroll to results section smoothly
 */
function scrollToResults() {
    $('html, body').animate({
        scrollTop: $('#recipes').offset().top - 100
    }, 800);
}

/**
 * Initialize smooth scrolling for navigation links
 */
function initializeSmoothScrolling() {
    $('a[href^="#"]').on('click', function(e) {
        e.preventDefault();
        
        const target = $(this.hash);
        if (target.length) {
            $('html, body').animate({
                scrollTop: target.offset().top - 80
            }, 800);
        }
    });
}

/**
 * Handle window resize events
 */
function handleWindowResize() {
    // Add any responsive adjustments here
    console.log('Window resized');
}

/**
 * Debounce function for performance optimization
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Handle refresh recipes button click
 */
function handleRefreshRecipes() {
    // Clear current recipes and load new ones
    $('#recipesGrid').empty();
    recipes = [];
    loadRandomRecipes();
}

/* ==========================================================================
   Initialize URL Parameters on Page Load
   ========================================================================== */

// Check URL parameters on page load
$(window).on('load', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const searchTerm = urlParams.get('search');
    
    if (searchTerm && !localStorage.getItem('lastSearch')) {
        $('#searchInput').val(searchTerm);
        performSearch();
    }
});

/* ==========================================================================
   Export functions for global access (if needed)
   ========================================================================== */

// Make certain functions globally accessible
window.clearSearch = clearSearch;
window.performSearch = performSearch;