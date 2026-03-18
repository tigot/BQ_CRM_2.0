FROM php:8.4-cli

# Установка системных зависимостей для сборки PHP-расширений
RUN apt-get update && apt-get install -y \
    git \
    curl \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    zip \
    unzip \
    libzip-dev \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Установка PHP расширений
RUN docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip

# Копируем Composer из официального образа
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www

# Сначала устанавливаем зависимости (кэширование)
COPY composer.json composer.lock* ./
RUN composer install --no-scripts --no-autoloader || echo 'No composer.lock'

# Копируем остальной код
COPY . .

# Оптимизируем загрузчик
RUN composer install --optimize-autoloader

# Права доступа (если нужно)
RUN chown -R www-data:www-data /var/www/storage /var/www/bootstrap/cache || true

EXPOSE 8000
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
