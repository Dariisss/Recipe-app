# 🍳 Книга Рецептів (Recipe Book App)

![Ionic](https://img.shields.io/badge/Ionic-%233880FF.svg?style=for-the-badge&logo=Ionic&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-%231199EE.svg?style=for-the-badge&logo=Capacitor&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)

Кросплатформенний мобільний додаток для пошуку, перегляду та збереження кулінарних рецептів. Реалізовано з використанням веб-технологій та нативних можливостей пристрою.

---

## ✨ Основний Функціонал

### 🔍 Пошук та Перегляд
* **Гібридний пошук:** Одночасний пошук по зовнішньому API (TheMealDB) та локальній базі даних користувача.
* **Детальна картка:** Відображення фото, країни походження, категорії, інгредієнтів та покрокової інструкції.
* **Адаптивний UI:** Інтерфейс підлаштовується під розмір екрану пристрою.

### 📸 Створення Рецептів (CRUD)
* **Камера та Галерея:** Використання нативного API `Capacitor Camera` для створення фотографій страв або вибору їх з галереї.
* **Локальне сховище:** Всі створені рецепти зберігаються в `Capacitor Preferences` (надійна персистентність даних).
* **Управління:** Можливість видалення власних рецептів.

### ❤️ Вибране
* Швидке додавання будь-якого рецепту (з API або власного) до списку "Улюблених".
* Окрема вкладка для швидкого доступу до збережених страв.

---

## 🛠 Технічний Стек

* **Core:** HTML5, CSS3 (Custom Properties), JavaScript (ES6 Modules).
* **Framework:** Ionic Framework (UI Components: Cards, Modals, Grids).
* **Native Bridge:** Capacitor JS (v7).
* **Plugins:**
    * `@capacitor/camera` — робота з камерою.
    * `@capacitor/preferences` — збереження JSON-даних.
    * `@capacitor/android` — збірка під Android.
* **Tooling:** Git, Prettier, Vite (як збирач).

---

## 📂 Структура Проекту

```text
project-root/
├── android/              # Нативний Android проект
├── src/                  # Вихідний код веб-додатку
│   ├── assets/           # Зображення та ресурси
│   ├── index.html        # Головна точка входу
│   ├── style.css         # Глобальні стилі
│   ├── script.js         # Основна логіка та роутинг
│   ├── addRecipeModal.js # Логіка модального вікна
│   └── ...
├── capacitor.config.json # Налаштування Capacitor
├── package.json          # Залежності проекту
└── README.md             # Документація
