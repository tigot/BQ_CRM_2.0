#!/bin/bash
set -e

echo "=== BQ CRM Backend Entrypoint ==="

# Ждём готовности MySQL (до 60 сек)
echo "⏳ Ожидание MySQL..."
MAX_RETRIES=30
RETRY=0
until mysqladmin ping -h"${DB_HOST:-app_db}" -u"${DB_USERNAME:-root}" -p"${DB_PASSWORD:-root}" --silent 2>/dev/null; do
    RETRY=$((RETRY + 1))
    if [ $RETRY -ge $MAX_RETRIES ]; then
        echo "❌ MySQL не доступен после $MAX_RETRIES попыток. Запуск без миграций."
        break
    fi
    echo "  MySQL не готов, попытка $RETRY/$MAX_RETRIES..."
    sleep 2
done

# Генерация ключа если нет
if [ -z "$APP_KEY" ] || [ "$APP_KEY" = "base64:" ]; then
    echo "🔑 Генерация APP_KEY..."
    php artisan key:generate --force || true
fi

# Кэширование конфигурации
echo "📦 Кэширование конфигурации..."
php artisan config:cache || true
php artisan route:cache || true
php artisan view:cache || true

# Миграции
echo "🗄️ Миграция базы данных..."
php artisan migrate --force || true

# Создание storage link
php artisan storage:link 2>/dev/null || true

echo "✅ Готово! Запуск сервисов..."
exec "$@"
