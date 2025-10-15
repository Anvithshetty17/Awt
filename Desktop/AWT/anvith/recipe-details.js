/**
 * Recipe Details Page - JavaScript
 * 
 * This file handles:
 * - URL parameter parsing for recipe ID
 * - Recipe details fetching from TheMealDB API
 * - Detailed recipe display
 * - Related recipes functionality
 * - Navigation and back functionality
 */

/* ==========================================================================
   Global Variables and Configuration
   ========================================================================== */

// TheMealDB API endpoints
const API = {
    getById: 'https://www.themealdb.com/api/json/v1/1/lookup.php?i=',
    getByCategory: 'https://www.themealdb.com/api/json/v1/1/filter.php?c=',
    getRandomByCategory: 'https://www.themealdb.com/api/json/v1/1/filter.php?c=',
    random: 'https://www.themealdb.com/api/json/v1/1/random.php'
};

// Global variables
let currentRecipe = null;
let recipeId = null;

/* ==========================================================================
   Document Ready - Initialize Application
   ========================================================================== */

$(document).ready(function() {
    console.log('Recipe Details page initialized');
    
    // Get recipe ID from URL parameters
    recipeId = getRecipeIdFromURL();
    
    if (recipeId) {
        loadRecipeDetails(recipeId);
    } else {
        showErrorMessage();
    }
    
    // Initialize other features
    initializeEventListeners();
    hideLoading();
});

/* ==========================================================================
   Event Listeners Setup
   ========================================================================== */

/**
 * Initialize all event listeners for the recipe details page
 */
function initializeEventListeners() {
    // Handle related recipe clicks (delegated event)
    $(document).on('click', '.related-recipe-card', handleRelatedRecipeClick);
    
    // Handle ingredient list interactions
    $(document).on('click', '.ingredient-item', handleIngredientClick);
    
    // Handle instruction steps
    $(document).on('click', '.instructions-step', handleInstructionStepClick);
    
    // Handle YouTube video clicks
    $(document).on('click', '.youtube-thumbnail', handleYouTubeClick);
    
    // Print recipe functionality
    $(document).on('click', '#printRecipeBtn', handlePrintRecipe);
    
    // Share recipe functionality
    $(document).on('click', '#shareRecipeBtn', handleShareRecipe);
}

/* ==========================================================================
   Recipe Loading and Display Functions
   ========================================================================== */

/**
 * Get recipe ID from URL parameters
 */
function getRecipeIdFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('id');
}

/**
 * Load recipe details from API
 */
function loadRecipeDetails(id) {
    showLoading();
    
    $.ajax({
        url: API.getById + id,
        method: 'GET',
        dataType: 'json',
        timeout: 10000,
        success: function(data) {
            if (data.meals && data.meals.length > 0) {
                currentRecipe = data.meals[0];
                displayRecipeDetails(currentRecipe);
                loadRelatedRecipes(currentRecipe.strCategory);
                updatePageTitle(currentRecipe.strMeal);
            } else {
                showErrorMessage();
            }
        },
        error: function(xhr, status, error) {
            console.error('Error loading recipe details:', error);
            showErrorMessage();
        },
        complete: function() {
            hideLoading();
        }
    });
}

/**
 * Display complete recipe details
 */
function displayRecipeDetails(recipe) {
    const ingredients = extractIngredients(recipe);
    const instructions = parseInstructions(recipe.strInstructions);
    const youtubeId = extractYouTubeId(recipe.strYoutube);
    
    const recipeContent = `
        <!-- Recipe Header -->
        <div class="row recipe-details-header text-center mb-5">
            <div class="col-12">
                <div class="container">
                    <h1 class="display-4 fw-bold mb-3">${recipe.strMeal}</h1>
                    <div class="mb-4">
                        <span class="badge badge-custom me-2">
                            <i class="bi bi-tag-fill me-1"></i>${recipe.strCategory}
                        </span>
                        ${recipe.strArea ? `<span class="badge badge-custom me-2"><i class="bi bi-geo-alt-fill me-1"></i>${recipe.strArea}</span>` : ''}
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Main Recipe Content -->
        <div class="row">
            <!-- Recipe Image and Info -->
            <div class="col-lg-5 mb-4">
                <img src="${recipe.strMealThumb}" 
                     class="recipe-main-image mx-auto d-block" 
                     alt="${recipe.strMeal}">
                
                <div class="recipe-info-card">
                    <h4 class="fw-bold mb-3">
                        <i class="bi bi-info-circle me-2"></i>Recipe Information
                    </h4>
                    
                    <div class="row text-center mb-4">
                        <div class="col-6">
                            <div class="border-end">
                                <h6 class="text-primary fw-bold">${ingredients.length}</h6>
                                <small class="text-muted">Ingredients</small>
                            </div>
                        </div>
                        <div class="col-6">
                            <h6 class="text-primary fw-bold">${instructions.length}</h6>
                            <small class="text-muted">Steps</small>
                        </div>
                    </div>
                    
                    <!-- Action Buttons -->
                    <div class="d-grid gap-2">
                        <button class="btn btn-primary" id="printRecipeBtn">
                            <i class="bi bi-printer me-2"></i>Print Recipe
                        </button>
                        <button class="btn btn-outline-primary" id="shareRecipeBtn">
                            <i class="bi bi-share me-2"></i>Share Recipe
                        </button>
                        ${recipe.strSource ? `
                        <a href="${recipe.strSource}" target="_blank" class="btn btn-outline-secondary">
                            <i class="bi bi-link-45deg me-2"></i>Original Source
                        </a>
                        ` : ''}
                    </div>
                </div>
            </div>
            
            <!-- Recipe Details -->
            <div class="col-lg-7">
                <!-- Ingredients Section -->
                <div class="mb-5">
                    <h4 class="fw-bold mb-3">
                        <i class="bi bi-list-ul me-2"></i>Ingredients
                    </h4>
                    <div class="row">
                        ${ingredients.map((ingredient, index) => `
                            <div class="col-md-6 mb-2">
                                <div class="ingredient-item" data-ingredient="${ingredient.name}">
                                    <strong>${ingredient.measure}</strong> ${ingredient.name}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <!-- Instructions Section -->
                <div class="mb-5">
                    <h4 class="fw-bold mb-3">
                        <i class="bi bi-card-text me-2"></i>Cooking Instructions
                    </h4>
                    ${instructions.map((instruction, index) => `
                        <div class="instructions-step" data-step="${index + 1}">
                            <div class="d-flex align-items-start">
                                <div class="step-number">${index + 1}</div>
                                <div class="step-content">${instruction}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <!-- YouTube Video Section -->
                ${youtubeId ? `
                <div class="mb-5">
                    <h4 class="fw-bold mb-3">
                        <i class="bi bi-play-circle me-2"></i>Video Tutorial
                    </h4>
                    <div class="ratio ratio-16x9 youtube-embed">
                        <iframe src="https://www.youtube.com/embed/${youtubeId}?rel=0" 
                                title="Recipe Video Tutorial" 
                                allowfullscreen
                                loading="lazy"></iframe>
                    </div>
                    <div class="mt-2 text-center">
                        <a href="${recipe.strYoutube}" target="_blank" class="btn btn-outline-danger">
                            <i class="bi bi-youtube me-2"></i>Watch on YouTube
                        </a>
                    </div>
                </div>
                ` : ''}
            </div>
        </div>
        
        <!-- Recipe Tips Section -->
        ${generateRecipeTips(recipe)}
        
        <!-- Nutrition Information (if available) -->
        ${generateNutritionInfo(recipe)}
    `;
    
    $('#recipeContent').html(recipeContent);
    $('#recipeDetailsSection').fadeIn();
}

/**
 * Generate recipe tips section
 */
function generateRecipeTips(recipe) {
    const tips = [
        "Read through all instructions before starting to cook.",
        "Prepare and measure all ingredients beforehand (mise en place).",
        "Taste and adjust seasoning as needed during cooking.",
        "Let meat rest for a few minutes after cooking for better flavor."
    ];
    
    return `
        <div class="row mt-5">
            <div class="col-12">
                <div class="card border-0 bg-light">
                    <div class="card-body">
                        <h5 class="fw-bold mb-3">
                            <i class="bi bi-lightbulb me-2 text-warning"></i>Cooking Tips
                        </h5>
                        <ul class="mb-0">
                            ${tips.map(tip => `<li class="mb-2">${tip}</li>`).join('')}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Generate nutrition information section (placeholder)
 */
function generateNutritionInfo(recipe) {
    return `
        <div class="row mt-4">
            <div class="col-12">
                <div class="card border-0 bg-primary text-white">
                    <div class="card-body text-center">
                        <h6 class="fw-bold mb-2">
                            <i class="bi bi-heart-pulse me-2"></i>Nutritional Information
                        </h6>
                        <p class="mb-0 small">
                            Detailed nutritional information is not available for this recipe. 
                            Please consult with a nutritionist for accurate dietary information.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Load related recipes based on category
 */
function loadRelatedRecipes(category) {
    if (!category) return;
    
    $.ajax({
        url: API.getByCategory + encodeURIComponent(category),
        method: 'GET',
        dataType: 'json',
        timeout: 10000,
        success: function(data) {
            if (data.meals && data.meals.length > 0) {
                // Filter out current recipe and limit to 6 recipes
                const relatedRecipes = data.meals
                    .filter(meal => meal.idMeal !== recipeId)
                    .slice(0, 6);
                
                if (relatedRecipes.length > 0) {
                    displayRelatedRecipes(relatedRecipes, category);
                }
            }
        },
        error: function(xhr, status, error) {
            console.log('Could not load related recipes:', error);
        }
    });
}

/**
 * Display related recipes
 */
function displayRelatedRecipes(recipes, category) {
    const relatedGrid = $('#relatedRecipesGrid');
    
    recipes.forEach((recipe, index) => {
        const recipeCard = `
            <div class="col-lg-4 col-md-6 mb-4">
                <div class="card related-recipe-card h-100" 
                     data-recipe-id="${recipe.idMeal}"
                     style="animation-delay: ${index * 0.1}s;">
                    <img src="${recipe.strMealThumb}" 
                         class="card-img-top" 
                         alt="${recipe.strMeal}"
                         style="height: 200px; object-fit: cover;">
                    <div class="card-body">
                        <h6 class="card-title">${recipe.strMeal}</h6>
                        <small class="text-muted">${category}</small>
                    </div>
                </div>
            </div>
        `;
        relatedGrid.append(recipeCard);
    });
    
    $('#relatedRecipesSection').fadeIn();
}

/* ==========================================================================
   Event Handlers
   ========================================================================== */

/**
 * Handle related recipe card clicks
 */
function handleRelatedRecipeClick(e) {
    const recipeId = $(this).data('recipe-id');
    if (recipeId) {
        window.location.href = `recipe-details.html?id=${recipeId}`;
    }
}

/**
 * Handle ingredient item clicks
 */
function handleIngredientClick(e) {
    $(this).toggleClass('selected');
    
    // Add visual feedback
    if ($(this).hasClass('selected')) {
        $(this).append('<i class="bi bi-check-circle-fill text-success ms-2"></i>');
    } else {
        $(this).find('.bi-check-circle-fill').remove();
    }
}

/**
 * Handle instruction step clicks
 */
function handleInstructionStepClick(e) {
    $(this).toggleClass('completed');
    
    // Add visual feedback
    const stepNumber = $(this).find('.step-number');
    if ($(this).hasClass('completed')) {
        stepNumber.html('<i class="bi bi-check text-white"></i>');
        $(this).addClass('bg-success text-white');
    } else {
        const stepNum = $(this).data('step');
        stepNumber.text(stepNum);
        $(this).removeClass('bg-success text-white');
    }
}

/**
 * Handle YouTube thumbnail clicks
 */
function handleYouTubeClick(e) {
    // This is handled by the embedded iframe
    console.log('YouTube video interaction');
}

/**
 * Handle print recipe functionality
 */
function handlePrintRecipe() {
    window.print();
}

/**
 * Handle share recipe functionality
 */
function handleShareRecipe() {
    if (navigator.share && currentRecipe) {
        navigator.share({
            title: `Recipe: ${currentRecipe.strMeal}`,
            text: `Check out this delicious ${currentRecipe.strMeal} recipe!`,
            url: window.location.href
        }).catch(err => {
            console.log('Error sharing:', err);
            fallbackShare();
        });
    } else {
        fallbackShare();
    }
}

/**
 * Fallback share functionality
 */
function fallbackShare() {
    // Copy URL to clipboard
    navigator.clipboard.writeText(window.location.href).then(() => {
        showAlert('Recipe URL copied to clipboard!', 'success');
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = window.location.href;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showAlert('Recipe URL copied to clipboard!', 'success');
    });
}

/* ==========================================================================
   Utility Functions
   ========================================================================== */

/**
 * Extract ingredients from recipe object
 */
function extractIngredients(recipe) {
    const ingredients = [];
    
    for (let i = 1; i <= 20; i++) {
        const ingredient = recipe[`strIngredient${i}`];
        const measure = recipe[`strMeasure${i}`];
        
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
 * Parse instructions into steps
 */
function parseInstructions(instructions) {
    if (!instructions) return ['Instructions not available'];
    
    // Split by periods, new lines, or step indicators
    const steps = instructions
        .split(/(?:\r?\n|\r|\.\s+)/)
        .map(step => step.trim())
        .filter(step => step.length > 10) // Filter out very short steps
        .map(step => {
            // Remove step numbers if present
            return step.replace(/^\d+[\.\)]\s*/, '');
        });
    
    return steps.length > 0 ? steps : [instructions];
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
 * Update page title
 */
function updatePageTitle(recipeName) {
    document.title = `${recipeName} - Recipe Finder`;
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
 * Show error message
 */
function showErrorMessage() {
    $('#recipeDetailsSection').hide();
    $('#errorMessage').fadeIn();
}

/**
 * Show alert message
 */
function showAlert(message, type = 'info') {
    // Create and show a toast notification
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show position-fixed" 
             style="top: 100px; right: 20px; z-index: 1050; min-width: 300px;" role="alert">
            <i class="bi bi-info-circle me-2"></i>${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    $('body').append(alertHtml);
    
    // Auto-dismiss after 3 seconds
    setTimeout(() => {
        $('.alert').fadeOut(300, function() {
            $(this).remove();
        });
    }, 3000);
}

/**
 * Go back function
 */
function goBack() {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = 'index.html';
    }
}

/* ==========================================================================
   Make functions globally accessible
   ========================================================================== */

window.goBack = goBack;