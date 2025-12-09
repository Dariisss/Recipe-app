import { CapacitorHttp } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineCustomElements } from '@ionic/pwa-elements/loader'; 

defineCustomElements(window);

// Зберігаємо поточний список рецептів (для пошуку по ID)
let currentRecipes = [];

/* --- Функція трансформації даних з TheMealDB --- */
function transformRecipeData(rawMeals) {
    if (!rawMeals) return [];
    return rawMeals.map(m => {
        let ingredients = [];
        for (let i = 1; i <= 20; i++) {
            if (m[`strIngredient${i}`] && m[`strIngredient${i}`].trim() !== "") {
                const measure = m[`strMeasure${i}`] ? ` (${m[`strMeasure${i}`]})` : '';
                ingredients.push(`${m[`strIngredient${i}`]}${measure}`);
            }
        }

        return {
            id: m.idMeal,
            name: m.strMeal,
            image: m.strMealThumb,
            category: m.strCategory || 'Різне',
            area: m.strArea || 'Світ',
            instructions: m.strInstructions,
            ingredients: ingredients,
            source: 'api'
        };
    });
}

/* Отримання всіх рецептів */
async function getMixedRecipes(query = '') {
    const { value } = await Preferences.get({ key: 'my_recipes' });
    const localRecipes = value ? JSON.parse(value) : [];
    
    const filteredLocal = localRecipes.filter(r => 
        r.name.toLowerCase().includes(query.toLowerCase())
    );

    const searchTerm = query.trim() === '' ? 'Chicken' : query.trim();
    const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(searchTerm)}`;
    
    let apiRecipes = [];
    try {
        const response = await CapacitorHttp.get({ url: url });
        if (response.data && response.data.meals) {
            apiRecipes = transformRecipeData(response.data.meals);
        }
    } catch (e) {
        console.error('API Error:', e);
    }

    return [...filteredLocal, ...apiRecipes];
}

/* --- Функція додавання в Обране --- */
async function addToFavorites(id) {
    const recipeToAdd = currentRecipes.find(r => r.id == id);
    if (!recipeToAdd) return;

    const { value } = await Preferences.get({ key: 'favorites' });
    const favorites = value ? JSON.parse(value) : [];

    if (favorites.some(fav => fav.id == id)) {
        alert('Цей рецепт вже в обраному! ❤️');
        return;
    }

    favorites.unshift(recipeToAdd);
    await Preferences.set({ key: 'favorites', value: JSON.stringify(favorites) });
    alert('Додано в улюблені! ❤️');
}

function renderRecipesHTML(recipes) {
    if (!recipes || recipes.length === 0) {
        return '<ion-col size="12" class="ion-text-center"><p>Нічого не знайдено 🍳</p></ion-col>';
    }
    return recipes.map(r => `
        <ion-col size="12" size-sm="6" size-md="4" class="ion-text-center">
            <ion-card style="position: relative;">
                <div class="fav-btn-wrapper" data-id="${r.id}">
                    <ion-icon name="heart"></ion-icon>
                </div>
                <div class="card-clickable" onclick="location.hash='#/recipe/${r.id}'">
                    <ion-img src="${r.image}" alt="${r.name}"></ion-img>
                    <ion-card-header>
                        <ion-card-subtitle>${r.category} | ${r.area}</ion-card-subtitle>
                        <ion-card-title>${r.name}</ion-card-title>
                    </ion-card-header>
                </div>
            </ion-card>
        </ion-col>
    `).join('');
}


// -----------------------------------------------------------
// ГОЛОВНА СТОРІНКА
// -----------------------------------------------------------

class HomePage extends HTMLElement {
    constructor() {
        super();
        this.handleSearch = this.handleSearch.bind(this);
        this.handleOpenModal = this.handleOpenModal.bind(this);
    }
    
    handleOpenModal() {
        document.getElementById('add-recipe-modal')?.present();
    }

    getHeaderHTML() {
        return `
            <ion-header>
                <ion-toolbar color="primary">
                    <ion-title>Смачні рецепти</ion-title>
                    <ion-buttons slot="end">
                         <ion-button href="/favorites">
                             <ion-icon name="heart" slot="icon-only"></ion-icon>
                        </ion-button>
                        <ion-button href="/my-recipes">
                             <ion-icon name="book" slot="icon-only"></ion-icon>
                        </ion-button>
                        <ion-button id="open-add-modal" fill="clear">
                                <ion-icon name="add" slot="icon-only"></ion-icon>
                        </ion-button>
                    </ion-buttons>
                </ion-toolbar>
                <ion-toolbar color="primary">
                    <ion-searchbar id="recipe-search" placeholder="Пошук (напр. Cake)..." debounce="500"></ion-searchbar>
                </ion-toolbar>
            </ion-header>
        `;
    }

    async connectedCallback() {
        this.innerHTML = this.getHeaderHTML() + `
             <ion-content class="ion-padding">
                 <ion-grid>
                     <ion-row id="recipe-grid" class="ion-justify-content-center"> 
                         <ion-spinner name="crescent"></ion-spinner>
                     </ion-row>
                 </ion-grid>
             </ion-content>
         `;
         
        this.attachEventListeners();
        await this.loadRecipes('');
    }

    attachEventListeners() {
        const openBtn = this.querySelector('#open-add-modal');
        if (openBtn) openBtn.addEventListener('click', this.handleOpenModal);

        const searchbar = this.querySelector('#recipe-search');
        if (searchbar) searchbar.addEventListener('ionInput', this.handleSearch);
    }

    async handleSearch(event) {
        const query = event.target.value;
        await this.loadRecipes(query);
    }

    async loadRecipes(query) {
        const grid = this.querySelector('#recipe-grid');
        if(!grid) return;
        
        const recipes = await getMixedRecipes(query);
        currentRecipes = recipes; 
        grid.innerHTML = renderRecipesHTML(recipes);

        grid.querySelectorAll('.fav-btn-wrapper').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); 
                const id = btn.getAttribute('data-id');
                addToFavorites(id);
            });
        });
    }
}

// -----------------------------------------------------------
// СТОРІНКА ДЕТАЛЕЙ РЕЦЕПТУ (RecipePage) - ТУТ БУЛИ ЗМІНИ
// -----------------------------------------------------------

class RecipePage extends HTMLElement {
    async connectedCallback() {
        const id = location.hash.split('/').pop();
        
        let recipe = currentRecipes.find(r => r.id == id);
        
        if (!recipe) {
             const loader = document.querySelector('ion-loading');
             await loader.present();
             
             const [favRes, myRes] = await Promise.all([
                 Preferences.get({ key: 'favorites' }),
                 Preferences.get({ key: 'my_recipes' })
             ]);

             const favorites = favRes.value ? JSON.parse(favRes.value) : [];
             const myRecipes = myRes.value ? JSON.parse(myRes.value) : [];
             
             recipe = favorites.find(r => r.id == id) || myRecipes.find(r => r.id == id);

             if (!recipe) {
                try {
                    const url = `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`;
                    const res = await CapacitorHttp.get({ url });
                    if(res.data.meals) {
                        recipe = transformRecipeData(res.data.meals)[0];
                    }
                } catch(e) { console.error(e); }
             }
             await loader.dismiss();
        }

        if (!recipe) {
            this.innerHTML = `<ion-content class="ion-padding"><h2>Рецепт не знайдено</h2><ion-button href="#/">Назад</ion-button></ion-content>`;
            return;
        }

        // Рендер інгредієнтів
        const ingredientsList = Array.isArray(recipe.ingredients) 
            ? recipe.ingredients.map(i => `<ion-item lines="none"><ion-icon name="ellipse" size="small" slot="start" style="font-size: 8px;color:var(--ion-color-primary);"></ion-icon>${i}</ion-item>`).join('')
            : `<p>${recipe.ingredients}</p>`;

        // ОНОВЛЕНИЙ HTML ДЛЯ СТОРІНКИ ДЕТАЛЕЙ
        this.innerHTML = `
             <ion-header>
                 <ion-toolbar color="primary">
                      <ion-buttons slot="start"><ion-back-button default-href="/"></ion-back-button></ion-buttons>
                      <ion-title>Деталі рецепту</ion-title>
                 </ion-toolbar>
             </ion-header>
             <ion-content>
                <div class="planet-details-container"> 
                    <ion-img src="${recipe.image}" class="recipe-hero-image"></ion-img>
                    
                    <div class="recipe-content-box">
                        <div class="recipe-category-label">${recipe.category} | ${recipe.area}</div>
                        <h1>${recipe.name}</h1>
                        
                        <h3>Інгредієнти:</h3>
                        <ion-list>${ingredientsList}</ion-list>
                        
                        <h3>Приготування:</h3>
                        <p style="white-space: pre-wrap;">${recipe.instructions}</p>
                    </div>
                </div>
             </ion-content>
        `;
    }
}

// -----------------------------------------------------------
// СТОРІНКА: МОЇ РЕЦЕПТИ
// -----------------------------------------------------------

class MyRecipesPage extends HTMLElement {
    async connectedCallback() {
        this.renderHeader();
        await this.loadMyRecipes();
    }

    renderHeader() {
        this.innerHTML = `
            <ion-header>
                <ion-toolbar color="primary">
                    <ion-buttons slot="start"><ion-back-button default-href="/"></ion-back-button></ion-buttons>
                    <ion-title>Моя Книга</ion-title>
                </ion-toolbar>
            </ion-header>
            <ion-content class="ion-padding">
                <ion-grid><ion-row id="my-recipes-grid"></ion-row></ion-grid>
            </ion-content>
        `;
    }

    async loadMyRecipes() {
        const { value } = await Preferences.get({ key: 'my_recipes' });
        const recipes = value ? JSON.parse(value) : [];
        const grid = this.querySelector('#my-recipes-grid');

        if (recipes.length === 0) {
            grid.innerHTML = '<ion-col size="12" class="ion-text-center"><p>Ви ще не створили власних рецептів.</p></ion-col>';
            return;
        }

        grid.innerHTML = recipes.map(r => `
            <ion-col size="12" size-sm="6" size-md="4">
                <ion-card style="position: relative;">
                    <div class="delete-btn-wrapper" data-id="${r.id}">
                        <ion-icon name="trash"></ion-icon>
                    </div>
                    <div class="card-clickable" onclick="location.hash='#/recipe/${r.id}'">
                        <ion-img src="${r.image}" alt="${r.name}"></ion-img>
                        <ion-card-header>
                            <ion-card-subtitle>${r.category}</ion-card-subtitle>
                            <ion-card-title>${r.name}</ion-card-title>
                        </ion-card-header>
                    </div>
                </ion-card>
            </ion-col>
        `).join('');

        grid.querySelectorAll('.delete-btn-wrapper').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteRecipe(btn.getAttribute('data-id'));
            });
        });
    }

    async deleteRecipe(id) {
        if (!confirm("Видалити цей рецепт назавжди?")) return;
        const { value } = await Preferences.get({ key: 'my_recipes' });
        let recipes = value ? JSON.parse(value) : [];
        recipes = recipes.filter(r => r.id != id);
        await Preferences.set({ key: 'my_recipes', value: JSON.stringify(recipes) });
        await this.loadMyRecipes();
        updateHomePage();
    }
}

// -----------------------------------------------------------
// СТОРІНКА: ОБРАНЕ
// -----------------------------------------------------------

class FavoritesPage extends HTMLElement {
    async connectedCallback() {
        this.innerHTML = `
            <ion-header>
                <ion-toolbar color="primary">
                    <ion-buttons slot="start"><ion-back-button default-href="/"></ion-back-button></ion-buttons>
                    <ion-title>Улюблені</ion-title>
                </ion-toolbar>
            </ion-header>
            <ion-content class="ion-padding">
                <ion-grid><ion-row id="fav-grid"></ion-row></ion-grid>
            </ion-content>
        `;
        await this.loadFavorites();
    }

    async loadFavorites() {
        const { value } = await Preferences.get({ key: 'favorites' });
        const recipes = value ? JSON.parse(value) : [];
        const grid = this.querySelector('#fav-grid');

        if (recipes.length === 0) {
            grid.innerHTML = '<ion-col size="12" class="ion-text-center"><p>Список улюблених порожній ❤️</p></ion-col>';
            return;
        }

        grid.innerHTML = recipes.map(r => `
            <ion-col size="12" size-sm="6" size-md="4">
                <ion-card style="position: relative;">
                    <div class="delete-fav-wrapper" data-id="${r.id}">
                        <ion-icon name="trash"></ion-icon>
                    </div>
                    <div class="card-clickable" onclick="location.hash='#/recipe/${r.id}'">
                        <ion-img src="${r.image}" alt="${r.name}"></ion-img>
                        <ion-card-header>
                            <ion-card-subtitle>${r.category}</ion-card-subtitle>
                            <ion-card-title>${r.name}</ion-card-title>
                        </ion-card-header>
                    </div>
                </ion-card>
            </ion-col>
        `).join('');

        grid.querySelectorAll('.delete-fav-wrapper').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeFromFavorites(btn.getAttribute('data-id'));
            });
        });
    }

    async removeFromFavorites(id) {
        if (!confirm("Прибрати з улюблених?")) return;
        const { value } = await Preferences.get({ key: 'favorites' });
        let recipes = value ? JSON.parse(value) : [];
        recipes = recipes.filter(r => r.id != id);
        await Preferences.set({ key: 'favorites', value: JSON.stringify(recipes) });
        await this.loadFavorites();
    }
}


customElements.define('home-page', HomePage);
customElements.define('recipe-page', RecipePage);
customElements.define('my-recipes-page', MyRecipesPage);
customElements.define('favorites-page', FavoritesPage);

export function updateHomePage() {
    const home = document.querySelector('home-page');
    if(home) home.loadRecipes(''); 
}