FROM php:8.4-cli-alpine

# Установка зависимостей
RUN apk add --no-cache \
    curl \
    libpng-dev \
    libxml2-dev \
    zip \
    unzip \
    libzip-dev \
    oniguruma-dev \
    icu-dev \
    linux-headers

RUN docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip intl opcache

# Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www

COPY . .

RUN chmod -R 777 storage bootstrap/cache
RUN composer install --no-dev --optimize-autoloader

EXPOSE 8000 8080

# Запуск: artisan serve + reverb + queue worker
CMD php artisan serve --host=0.0.0.0 --port=8000 & \
    php artisan reverb:start --host=0.0.0.0 --port=8080 & \
    php artisan queue:work --tries=3 & \
    wait
