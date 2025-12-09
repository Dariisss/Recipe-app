import { updateHomePage } from './script.js';
import { Preferences } from '@capacitor/preferences';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'; 

document.addEventListener('DOMContentLoaded', () => {

    const modal = document.getElementById('add-recipe-modal');
    if (!modal) return;

    const closeBtn = modal.querySelector('#close-add-modal');
    const confirmBtn = modal.querySelector('#confirm-add-recipe'); 
    const photoBtn = modal.querySelector('#add-photo-btn');
    const imgPreview = modal.querySelector('#recipePreviewImage');
    const imgInput = modal.querySelector('#recipeImageSrc');

    // --- ЛОГІКА КАМЕРИ ДЛЯ МОДАЛКИ ---
    photoBtn.addEventListener('click', async () => {
        try {
            const image = await Camera.getPhoto({
                quality: 80,
                allowEditing: false,
                resultType: CameraResultType.Uri,
                source: CameraSource.Prompt // Питає: Камера чи Галерея?
            });

            // Показуємо прев'ю
            imgPreview.src = image.webPath;
            // Зберігаємо шлях у прихований інпут, щоб потім записати в об'єкт
            imgInput.value = image.webPath;

        } catch (error) {
            console.log('User cancelled or error:', error);
        }
    });

    closeBtn.addEventListener('click', async () => {
        await modal.dismiss();
    });

    confirmBtn.addEventListener('click', async () => {
        const name = modal.querySelector('#recipeName').value.trim();
        const category = modal.querySelector('#recipeCategory').value.trim();
        const area = modal.querySelector('#recipeArea').value.trim();
        const instructions = modal.querySelector('#recipeInstructions').value.trim();
        const ingredientsRaw = modal.querySelector('#recipeIngredients').value.trim();
        const imageSrc = imgInput.value; // Беремо з фото

        if (!name || !instructions || !ingredientsRaw) {
            alert('Заповніть назву, інструкцію та інгредієнти!');
            return;
        }

        // Формуємо об'єкт рецепту
        const newRecipe = {
            id: Date.now(), // Унікальний ID
            name: name,
            image: imageSrc || 'assets/placeholder.png', // Якщо фото не обрали - заглушка
            category: category || 'Моє',
            area: area || 'Домашня',
            instructions: instructions,
            ingredients: ingredientsRaw.split(',').map(i => i.trim()).filter(i => i),
            source: 'local'
        };

        try {
            // 1. Отримуємо збережені
            const { value } = await Preferences.get({ key: 'my_recipes' });
            const savedRecipes = value ? JSON.parse(value) : [];
            
            // 2. Додаємо
            savedRecipes.unshift(newRecipe); // Додаємо на початок

            // 3. Зберігаємо
            await Preferences.set({
                key: 'my_recipes',
                value: JSON.stringify(savedRecipes)
            });

            // 4. Чистимо форму
            modal.querySelectorAll('ion-input, ion-textarea').forEach(el => el.value = '');
            imgInput.value = '';
            imgPreview.src = 'assets/placeholder.png'; // Скидаємо прев'ю

            // 5. Закриваємо і оновлюємо
            await modal.dismiss();
            updateHomePage(); // Виклик функції з script.js
            
            alert('Рецепт додано!');

        } catch (error) {
            console.error('Помилка:', error);
            alert('Помилка збереження.');
        }
    });
});