<h1 align="center">Погодная станция ESP32-S3</h1>

<p align="center"><b>Сенсорная погодная станция для Waveshare ESP32-S3 с RGB-экраном 1024 × 600.<br>Прогноз Open-Meteo по Wi-Fi, интерфейс LVGL на русском языке и офлайн-кеш.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/MCU-ESP32--S3-E7352C?logo=espressif&logoColor=white" alt="ESP32-S3">
  <img src="https://img.shields.io/badge/ESP--IDF-5.4.0-E7352C?logo=espressif&logoColor=white" alt="ESP-IDF 5.4.0">
  <img src="https://img.shields.io/badge/PlatformIO-espressif32%206.10.0-F5822A?logo=platformio&logoColor=white" alt="PlatformIO espressif32 6.10.0">
  <img src="https://img.shields.io/badge/LVGL-8.4.0-343839" alt="LVGL 8.4.0">
  <img src="https://img.shields.io/badge/language-C-A8B9CC?logo=c&logoColor=white" alt="C">
  <img src="https://img.shields.io/badge/data-Open--Meteo-2C7BE5" alt="Open-Meteo">
</p>

<p align="center"><a href="README.md">EN</a> | <b>RU</b> | <a href="README.ua.md">UA</a> &nbsp;·&nbsp; <a href="#быстрый-старт">Быстрый старт</a> &nbsp;·&nbsp; <a href="#конфигурация">Конфигурация</a> &nbsp;·&nbsp; <a href="#запись-на-плату">Запись на плату</a> &nbsp;·&nbsp; <a href="docs/deployment.md">Инструкция</a> &nbsp;·&nbsp; <a href="docs/screenshots/README.md">Все экраны</a></p>

![Текущая погода Open-Meteo в общем интерфейсе LVGL, 1024 × 600](docs/screenshots/live-1024x600.png)

<sub>Скриншот настольного предпросмотра с реальным ответом Open-Meteo, полученным 20 ноября 2026 года. Это тот же UI, что на устройстве, а не фотография платы. Данные зафиксированы в момент съёмки.</sub>

## Почему этот проект

- **Один UI для двух целей.** Прошивка и настольный предпросмотр на SDL2 собирают одни и те же компоненты LVGL, шрифты и изображения, поэтому экран можно проверить на компьютере до записи на плату.
- **Никаких секретов в прошивке.** Все настройки лежат в одном внешнем `config.json` в отдельном разделе LittleFS только для чтения. Встроенного пароля, captive portal и резервных настроек в NVS нет.
- **Строгая конфигурация.** Все поля обязательны. Неверные типы, неизвестные и повторяющиеся поля, повреждённый JSON и файлы больше 8192 байт отклоняются, а экран называет ошибочное поле.
- **Работа без сети.** Последний корректный прогноз хранится в отдельном кеше LittleFS с CRC и используется только для той же локации. При сбоях сети он остаётся на экране, повторные запросы идут с паузой.
- **Сеть отделена от интерфейса.** Загрузка идёт в фоновом потоке и передаётся в UI через ограниченную очередь. HTTPS проверяет сертификат и ограничивает ответ 64 KiB.
- **Есть тесты.** 15 проверок CTest охватывают конфигурацию, разбор данных, часовые пояса, фазу Луны, кеш, повторы запросов, контролируемые сетевые сбои и навигацию касанием на двух разрешениях. Прогон с ASan/UBSan тоже пройден.

## Что показывает станция

- Текущую температуру, ощущаемую температуру, влажность и давление.
- Ближайшие шесть часов и прогноз на пять дней.
- Вероятность осадков, ветер в карточке часа, минимум и максимум дня.
- Восход, закат и расчётную фазу Луны.
- Время последней загрузки, состояние сети и устаревание прогноза.

Карточки часа и дня открываются касанием и закрываются кнопкой «Назад» или Escape в настольном предпросмотре. Кнопка «Обновить» не обходит минимальный интервал 60 секунд. Настройки редактируются на компьютере; экрана настроек на устройстве нет.

## Скриншоты

Дневной и ночной примеры используют фиксированные демонстрационные данные и помечены «Демо». В режиме `weather` фикстура не подменяет данные API.

| День (демо) | Ночь (демо) |
| --- | --- |
| ![Дневной экран, демо](docs/screenshots/day-1024x600.png) | ![Ночной экран, демо](docs/screenshots/night-1024x600.png) |
| **Карточка часа** | **Без сети, с кешем** |
| ![Подробности часа](docs/screenshots/hour-1024x600.png) | ![Реальный сохранённый прогноз без сети](docs/screenshots/cached-offline-1024.png) |

[Все экраны и условия съёмки](docs/screenshots/README.md): карточка дня, ошибки конфигурации, первый запуск без сети и проверки длинных значений.

## Аппаратная часть

| Параметр | Значение |
| --- | --- |
| Профиль по умолчанию | `waveshare-lcd5b` |
| MCU | ESP32-S3 |
| Flash / PSRAM | 16 MB / 8 MB octal |
| Дисплей | RGB565, 1024 × 600, landscape |
| Touch / расширитель | GT911 / CH422G |
| Платформа | `espressif32@6.10.0`, ESP-IDF `5.4.0` |
| UI | LVGL `8.4.0`, JetBrains Mono |
| Файловая система | ESP LittleFS `1.19.1` |

Разрешение подтверждено регистрами работающей заводской прошивки. Отдельный профиль `waveshare-lcd5` рассчитан на экран **800 × 480**; его тайминги не подходят экрану 1024 × 600.

> [!IMPORTANT]
> **Загрузчик записывается с заголовком DIO.** Во время работы он сам включает QIO. Принудительный QIO при записи загрузчика уже приводил на этой плате к чёрному экрану и ROM watchdog resets.

Пины, RGB-тайминги, линии reset и настройки памяти описаны в [docs/hardware.md](docs/hardware.md) и в [переносимом хендофе дисплея](docs/board-handoff.md). Все пины и тайминги платы собраны в [`include/board_profile.h`](include/board_profile.h).

## Быстрый старт

Проверенная среда: macOS ARM64 с UV, PlatformIO Core, Command Line Tools для Xcode и SDL2. CMake `3.30.5`, Ninja `1.11.1.3` и Python `3.12` для настольной сборки запускаются через UV, отдельно их ставить не нужно. Первая сборка скачивает закреплённые зависимости; пароль Wi-Fi для неё не нужен.

```sh
xcode-select -p
brew install uv sdl2
uv tool install --python 3.12 platformio   # если PlatformIO ещё не установлен

git clone https://github.com/shaposhnikoff/esp32-weather-station.git
cd esp32-weather-station

# Для стандартной установки PlatformIO Core:
export PATH="$HOME/.platformio/penv/bin:$PATH"

make firmware   # сборка waveshare-lcd5b через PlatformIO
make desktop    # предпросмотр SDL2, валидатор и тесты
```

Результаты:

- `.pio/build/waveshare-lcd5b/firmware.bin`: приложение для платы, рядом `bootloader.bin` и `partitions.bin`.
- `build-desktop/weather-preview`: настольный предпросмотр.
- `build-desktop/weather-config-check`: проверка конфигурации.

Прошивка собирается с `-j 1`: параллельная сборка SCons в проверенной среде работала нестабильно. Цель `desktop` передаёт CMake `-DCMAKE_PREFIX_PATH=/opt/homebrew`; другие системы не проверялись. Локальные сборки и приватные образы в Git не входят.

## Конфигурация

Единственный источник пользовательских настроек — внешний **`config.json`**. Шаблон [config.example.json](config.example.json) настроен на Киев. Приватную копию держи вне репозитория:

```sh
install -d -m 700 "$HOME/.local/share/weather-station/config"
CONFIG="$HOME/.local/share/weather-station/config/config.json"
if [ ! -e "$CONFIG" ]; then
  cp config.example.json "$CONFIG"
fi
chmod 600 "$CONFIG"

# Отредактируй файл, затем проверь его (секреты не печатаются):
./build-desktop/weather-config-check "$CONFIG"
```

| Поле | Значение |
| --- | --- |
| `schema_version` | `1` |
| `mode` | `weather`, `demo` или `diagnostics` |
| `wifi.ssid` | Имя сети Wi-Fi 2,4 GHz, до 32 байт |
| `wifi.password` | 8–63 байта, 64 шестнадцатеричных символа или пустая строка для открытой сети |
| `wifi.ntp_server` | Сервер времени, например `pool.ntp.org` |
| `location.name` | Название на экране |
| `location.latitude`, `location.longitude` | Координаты в градусах |
| `location.timezone` | IANA timezone для погодного API, например `Europe/Kyiv` |
| `location.posix_timezone` | Соответствующее правило POSIX с DST, например `EET-2EEST,M3.5.0/3,M10.5.0/4` |
| `display.brightness` | `0`–`100`; `0` выключает подсветку, промежуточные значения дают программное затемнение |
| `display.large_text` | `true` или `false` |
| `weather.update_seconds` | Интервал обновления, `60`–`86400` |
| `weather.request_timeout_ms` | Таймаут HTTPS, `1000`–`60000` |
| `weather.stale_after_seconds` | Порог устаревания, от интервала обновления до `604800` |
| `weather.cache_write_seconds` | Минимальный интервал записи кеша, `60`–`86400` |

Все поля обязательны, комментарии в JSON не допускаются. Изменения применяются после перезапуска без пересборки.

Режимы:

- `weather` — реальная погода; плата подключается к настроенной сети Wi-Fi.
- `demo` — явно помеченная фикстура, без сети и без записи в рабочий кеш.
- `diagnostics` — проверка дисплея и координат касания.

На компьютере предпросмотр использует подключение к интернету самой ОС:

```sh
./build-desktop/weather-preview --config "$CONFIG"
./build-desktop/weather-preview --config "$CONFIG" --screenshot weather.bmp
```

Без файла или при ошибке обязательного поля UI предлагает исправить внешний файл. Не добавляй настоящий `config.json` и его Flash-образ в репозиторий: в них пароль Wi-Fi. Оба уже перечислены в `.gitignore`.

## Запись на плату

Полная процедура с настройкой переменных и восстановлением описана в [docs/deployment.md](docs/deployment.md):

1. Первоначальная запись согласованного комплекта загрузчика, таблицы разделов и приложения из одной сборки.
2. Размещение всего `config.json` в отдельном разделе LittleFS.
3. Обновление одного приложения с сохранением настроек и кеша.
4. Проверка serial-лога и восстановление после неудачной записи.

| Файл | Назначение | Адрес |
| --- | --- | --- |
| `.pio/build/waveshare-lcd5b/bootloader.bin` | Загрузчик | `0x0` |
| `.pio/build/waveshare-lcd5b/partitions.bin` | Таблица разделов | `0x8000` |
| `.pio/build/waveshare-lcd5b/firmware.bin` | Приложение (раздел 6 MiB) | `0x10000` |
| Раздел `config` | LittleFS, `/config/config.json`, только чтение в прошивке | `0x610000` |
| Раздел `cache` | LittleFS, последний корректный прогноз | `0x710000` |

Загрузка конфигурации помощником и просмотр журнала:

```sh
pio device list
sh tools/provision-config.sh "$CONFIG" /dev/cu.usbmodemXXXX
pio device monitor --port /dev/cu.usbmodemXXXX --baud 115200
```

Помощник рассчитан на Python в `$PLATFORMIO_CORE_DIR/penv/bin/python`. Для другой установки выбор интерпретатора и ручная запись образа описаны в инструкции. Если перед этим на плате был другой проект, нужна совместимая таблица разделов: одного `firmware.bin` может быть недостаточно.

Признаки нормального запуска в журнале:

```text
mode:DIO
Found 8MB PSRAM device
Weather UI ready: ... panel=1024x600 mode=0
Wi-Fi connected; IP acquired
LIVE weather received: HTTP 200, temperature ... C, hours=120
```

### Если что-то не так

- **Порт занят:** закрой serial monitor и другие программы с этим USB-портом.
- **esptool не подключается:** удерживай BOOT, нажми и отпусти RESET, отпусти BOOT и повтори запись. При нестабильной связи используй `--baud 115200`.
- **Чёрный экран и ROM watchdog reset:** проверь профиль `waveshare-lcd5b` и восстанови загрузчик командой первоначальной записи с DIO.
- **Ошибка `config.json`:** исправь поле, указанное `weather-config-check`, и заново загрузи весь файл.
- **`partition "config" could not be found`:** в таблице разделов нет нужной записи. Восстанови загрузчик, таблицу и приложение из одного комплекта, затем загрузи JSON.
- **Нет Wi-Fi:** проверь имя сети, пароль и что сеть 2,4 GHz, затем снова загрузи конфигурацию.
- **Wi-Fi есть, HTTPS не работает:** проверь доступ к NTP, DNS и Open-Meteo.

## Как это работает

При старте прошивка монтирует раздел конфигурации только для чтения и полностью проверяет `config.json`. При корректном файле она применяет часовой пояс, запускает расширитель CH422G, LCD и GT911, выделяет кадровый буфер RGB565 в PSRAM и запускает LVGL. Композиция 800 × 480 масштабируется до 1000 × 600 и центрируется на экране 1024 × 600.

В режиме `weather` UI сначала показывает кеш для этой локации. Фоновый поток подключается к Wi-Fi, синхронизирует время по NTP для проверки сертификатов, загружает Open-Meteo по проверенному HTTPS, проверяет ответ, атомарно сохраняет кеш с настроенным интервалом и передаёт копию снимка в UI через ограниченную очередь. При ошибке остаётся последний снимок и планируется повтор.

Mermaid-схемы: [работа станции](docs/diagrams/station-flow.md), [погодные данные](docs/diagrams/weather-data-flow.md), [интерфейс](docs/diagrams/weather-ui-flow.md).

## Проверки и статус

```sh
uv tool run --python 3.12 --from cmake==3.30.5 \
  --with ninja==1.11.1.3 ctest --test-dir build-desktop --output-on-failure
```

Зарегистрировано 15 тестов: пять сценариев сетевого потока, шесть групп погодных данных (fixture, incomplete, malformed, time, policy, cache), проверка конфигурации, UI на 800 × 480 и 1024 × 600 и проверка настроек LVGL. Сетевые тесты подменяют только транспорт libcurl; радиомодуль ESP32 они не эмулируют.

Финальная сборка записана на плату: проверены хеши образов, DIO boot, 8 MB PSRAM, подключение Wi-Fi и HTTP 200 от Open-Meteo, владелец подтвердил погодный экран. Длительная стабильность, калибровка касаний по всем углам и перебои радиосвязи под нагрузкой пока не подтверждены.

OTA **не реализовано**. Обновление по Wi-Fi с двумя слотами и откатом записано в [tasks/todo.md](tasks/todo.md). Подробные результаты сборок — в [docs/release.md](docs/release.md).

## Структура проекта

| Путь | Содержимое |
| --- | --- |
| `firmware/main/`, `include/` | Запуск ESP32, драйверы и профиль платы |
| `components/weather_data/` | Модель данных, разбор Open-Meteo, время, кеш и политика повторов |
| `components/weather_app/` | Проверка единого файла конфигурации |
| `components/weather_ui/`, `assets/` | Общий UI, иконки, шрифты и пейзажи |
| `desktop/`, `fixtures/`, `tests/` | Предпросмотр SDL2, демо-данные и тесты |
| `tools/` | Валидатор конфигурации, помощник записи, генераторы ресурсов |

| Документ | Содержимое |
| --- | --- |
| [deployment.md](docs/deployment.md) | Сборка, настройка, запись и восстановление |
| [hardware.md](docs/hardware.md) | Профиль платы, пины, тайминги и память |
| [board-handoff.md](docs/board-handoff.md) | Параметры рабочего дисплея для другого проекта |
| [weather-data.md](docs/weather-data.md) | Контракт погодных данных |
| [release.md](docs/release.md) | Подробные результаты сборок и ограничения |
| [acceptance.md](docs/acceptance.md) | Подтверждение требований |
| [handoff.md](docs/handoff.md) | История разработки и передачи этапов |
| [DESIGN.md](DESIGN.md) | Композиция, цвета и правила взаимодействия |

## Данные, ресурсы и лицензия

Погодные данные предоставляет **Open-Meteo**; атрибуция отображается на экране «О данных». Фаза Луны рассчитывается по методу SunCalc. Пейзажи и погодные иконки созданы для проекта; шрифт JetBrains Mono распространяется по SIL OFL. Подробности и тексты сторонних лицензий: [third-party-licenses.md](docs/third-party-licenses.md), [assets/README.md](assets/README.md).

Файла лицензии для собственного кода проекта в репозитории пока нет.
