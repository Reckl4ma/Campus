@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0.." || exit /b 1

if not exist "compose.yaml" (
    echo Поместите папку Data loading в корень проекта рядом с compose.yaml.
    goto failed
)
if not exist "Data loading\example.sql" (
    echo В папке Data loading отсутствует файл example.sql.
    goto failed
)

echo Подготовка базы данных Campus...
docker compose -f compose.yaml up -d --no-recreate --wait --wait-timeout 120 database
if errorlevel 1 (
    echo Не удалось запустить базу данных. Проверьте, что Docker Desktop работает.
    goto failed
)

echo Загрузка демонстрационных данных...
docker compose -f compose.yaml exec -T database psql -X -q -v ON_ERROR_STOP=1 -U postgres -d campus -o /dev/null < "Data loading\example.sql"
if errorlevel 1 goto failed

echo Загружено 20 компьютеров. Созданы пользователи admin и reader.
echo Папку Data loading можно удалить.
popd
pause
exit /b 0

:failed
echo Загрузка не выполнена.
popd
pause
exit /b 1
