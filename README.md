<h1 align="center">ESP32-S3 Weather Station</h1>

<p align="center"><b>A touchscreen weather station for the Waveshare ESP32-S3 1024 × 600 RGB display.<br>Open-Meteo forecasts over Wi-Fi, an LVGL interface in Russian, and an offline cache.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/MCU-ESP32--S3-E7352C?logo=espressif&logoColor=white" alt="ESP32-S3">
  <img src="https://img.shields.io/badge/ESP--IDF-5.4.0-E7352C?logo=espressif&logoColor=white" alt="ESP-IDF 5.4.0">
  <img src="https://img.shields.io/badge/PlatformIO-espressif32%206.10.0-F5822A?logo=platformio&logoColor=white" alt="PlatformIO espressif32 6.10.0">
  <img src="https://img.shields.io/badge/LVGL-8.4.0-343839" alt="LVGL 8.4.0">
  <img src="https://img.shields.io/badge/language-C-A8B9CC?logo=c&logoColor=white" alt="C">
  <img src="https://img.shields.io/badge/data-Open--Meteo-2C7BE5" alt="Open-Meteo">
</p>

<p align="center"><b>EN</b> | <a href="README.ru.md">RU</a> | <a href="README.ua.md">UA</a> &nbsp;·&nbsp; <a href="#quick-start">Quick start</a> &nbsp;·&nbsp; <a href="#configuration">Configuration</a> &nbsp;·&nbsp; <a href="#flashing">Flashing</a> &nbsp;·&nbsp; <a href="docs/deployment.md">Deployment guide</a> &nbsp;·&nbsp; <a href="docs/screenshots/README.md">All screens</a></p>

![Live Open-Meteo forecast on the shared LVGL interface, 1024 × 600](docs/screenshots/live-1024x600.png)

<sub>Desktop preview with a real Open-Meteo response captured on 20 November 2026. It is the same UI the board runs, not a photo of the board. The data is frozen at capture time.</sub>

## Why this project

- **One UI, two targets.** The firmware and the SDL2 desktop preview build the same LVGL components, fonts and artwork, so the screen can be checked on a computer before flashing.
- **No secrets in the firmware.** All settings live in one external `config.json` on its own read-only LittleFS partition. There is no built-in password, captive portal or NVS fallback.
- **Strict configuration.** Every field is required. Wrong types, unknown or duplicate fields, broken JSON and files over 8192 bytes are rejected, and the screen names the bad field.
- **Works offline.** The last valid forecast is kept in a separate LittleFS cache with a CRC and is used only for the same location. Network failures keep it on screen and retry with a delay.
- **Network code stays off the UI.** Fetching runs in a background worker and reaches the UI through a bounded queue. HTTPS verifies the certificate and caps the response at 64 KiB.
- **Tested.** 15 CTest checks cover configuration, parsing, time zones, the moon phase, the cache, retries, controlled network failures and touch navigation at two resolutions. An ASan/UBSan run passed as well.

## What the screen shows

- Current temperature, feels-like temperature, humidity and pressure.
- The next six hours and a five-day forecast.
- Precipitation probability, wind in the hour card, daily minimum and maximum.
- Sunrise, sunset and a calculated moon phase.
- Last update time, network state and forecast staleness.

Hour and day cards open on touch and close with **Назад** (Back) or Escape in the desktop preview. The **Обновить** (Refresh) button never bypasses the 60-second minimum interval. Settings are edited on a computer; there is no settings screen on the device.

## Screenshots

The day and night examples use fixed demo data and carry the «Демо» label. In `weather` mode the demo fixture never replaces API data.

| Day (demo) | Night (demo) |
| --- | --- |
| ![Day screen, demo data](docs/screenshots/day-1024x600.png) | ![Night screen, demo data](docs/screenshots/night-1024x600.png) |
| **Hour card** | **Offline with cached forecast** |
| ![Hour details card](docs/screenshots/hour-1024x600.png) | ![Real cached forecast while offline](docs/screenshots/cached-offline-1024.png) |

[All screens and how they were captured](docs/screenshots/README.md): day card, configuration errors, first start without network, long-value checks.

## Hardware

| Item | Value |
| --- | --- |
| Default profile | `waveshare-lcd5b` |
| MCU | ESP32-S3 |
| Flash / PSRAM | 16 MB / 8 MB octal |
| Display | RGB565, 1024 × 600, landscape |
| Touch / IO expander | GT911 / CH422G |
| Platform | `espressif32@6.10.0`, ESP-IDF `5.4.0` |
| UI | LVGL `8.4.0`, JetBrains Mono |
| File system | ESP LittleFS `1.19.1` |

The resolution was confirmed from the LCD registers of the running factory firmware. A separate `waveshare-lcd5` profile targets an **800 × 480** panel; its timings do not work on the 1024 × 600 screen.

> [!IMPORTANT]
> **Write the bootloader with a DIO header.** The bootloader switches to QIO at runtime. Forcing QIO when writing the bootloader caused a black screen and ROM watchdog resets on this board.

Pins, RGB timings, reset lines and memory settings are in [docs/hardware.md](docs/hardware.md) and the portable [display handoff](docs/board-handoff.md). All board pins and timings live in [`include/board_profile.h`](include/board_profile.h).

## Quick start

The verified environment is macOS ARM64 with UV, PlatformIO Core, the Xcode Command Line Tools and SDL2. CMake `3.30.5`, Ninja `1.11.1.3` and Python `3.12` for the desktop build run through UV, so they need no separate install. The first build downloads pinned dependencies; it does not need a Wi-Fi password.

```sh
xcode-select -p
brew install uv sdl2
uv tool install --python 3.12 platformio   # if PlatformIO is not installed yet

git clone https://github.com/shaposhnikoff/esp32-weather-station.git
cd esp32-weather-station

# For a standard PlatformIO Core install:
export PATH="$HOME/.platformio/penv/bin:$PATH"

make firmware   # PlatformIO build of waveshare-lcd5b
make desktop    # SDL2 preview, validator and tests
```

Outputs:

- `.pio/build/waveshare-lcd5b/firmware.bin`: the board application, with `bootloader.bin` and `partitions.bin` next to it.
- `build-desktop/weather-preview`: the desktop preview.
- `build-desktop/weather-config-check`: the configuration validator.

The firmware builds with `-j 1` because parallel SCons builds were unstable in the verified environment. The `desktop` target passes `-DCMAKE_PREFIX_PATH=/opt/homebrew` to CMake; other hosts are not verified. Local builds and private images are ignored by Git.

## Configuration

The only source of user settings is an external **`config.json`**. The template [config.example.json](config.example.json) is set up for Kyiv. Keep your private copy outside the repository:

```sh
install -d -m 700 "$HOME/.local/share/weather-station/config"
CONFIG="$HOME/.local/share/weather-station/config/config.json"
if [ ! -e "$CONFIG" ]; then
  cp config.example.json "$CONFIG"
fi
chmod 600 "$CONFIG"

# Edit the file, then check it (secret values are not printed):
./build-desktop/weather-config-check "$CONFIG"
```

| Field | Value |
| --- | --- |
| `schema_version` | `1` |
| `mode` | `weather`, `demo` or `diagnostics` |
| `wifi.ssid` | 2.4 GHz Wi-Fi network name, up to 32 bytes |
| `wifi.password` | 8 to 63 bytes, 64 hex characters, or an empty string for an open network |
| `wifi.ntp_server` | Time server, for example `pool.ntp.org` |
| `location.name` | Name shown on screen |
| `location.latitude`, `location.longitude` | Coordinates in degrees |
| `location.timezone` | IANA time zone for the weather API, for example `Europe/Kyiv` |
| `location.posix_timezone` | Matching POSIX rule with DST, for example `EET-2EEST,M3.5.0/3,M10.5.0/4` |
| `display.brightness` | `0` to `100`; `0` turns the backlight off, values in between use software dimming |
| `display.large_text` | `true` or `false` |
| `weather.update_seconds` | Update interval, `60` to `86400` |
| `weather.request_timeout_ms` | HTTPS timeout, `1000` to `60000` |
| `weather.stale_after_seconds` | Staleness threshold, from the update interval up to `604800` |
| `weather.cache_write_seconds` | Minimum cache write interval, `60` to `86400` |

All fields are required and JSON comments are not allowed. Changes apply after a restart, without rebuilding.

Modes:

- `weather`: real weather; the board joins the configured Wi-Fi network.
- `demo`: a clearly labelled fixture, with no network access and no writes to the cache.
- `diagnostics`: display and touch coordinate check.

On a computer the preview uses the host's own internet connection:

```sh
./build-desktop/weather-preview --config "$CONFIG"
./build-desktop/weather-preview --config "$CONFIG" --screenshot weather.bmp
```

If the file is missing or a required field is wrong, the UI asks you to fix the external file. Never commit a real `config.json` or a flash image made from it: they contain the Wi-Fi password. Both are already in `.gitignore`.

## Flashing

The full procedure, with variable setup and recovery steps, is in [docs/deployment.md](docs/deployment.md). It covers:

1. The first write of a matching bootloader, partition table and application from one build.
2. Writing the whole `config.json` to its own LittleFS partition.
3. Updating only the application while keeping settings and cache.
4. Checking the serial log and recovering from a failed write.

| File | Purpose | Address |
| --- | --- | --- |
| `.pio/build/waveshare-lcd5b/bootloader.bin` | Bootloader | `0x0` |
| `.pio/build/waveshare-lcd5b/partitions.bin` | Partition table | `0x8000` |
| `.pio/build/waveshare-lcd5b/firmware.bin` | Application (6 MiB slot) | `0x10000` |
| `config` partition | LittleFS, `/config/config.json`, read-only in firmware | `0x610000` |
| `cache` partition | LittleFS, last valid forecast | `0x710000` |

Upload the configuration with the helper and watch the log:

```sh
pio device list
sh tools/provision-config.sh "$CONFIG" /dev/cu.usbmodemXXXX
pio device monitor --port /dev/cu.usbmodemXXXX --baud 115200
```

The helper expects Python at `$PLATFORMIO_CORE_DIR/penv/bin/python`. For other installs, the guide explains how to pick the interpreter and write the image by hand. When the board last ran a different project, a compatible partition table is needed: `firmware.bin` alone may not be enough.

A normal boot log contains:

```text
mode:DIO
Found 8MB PSRAM device
Weather UI ready: ... panel=1024x600 mode=0
Wi-Fi connected; IP acquired
LIVE weather received: HTTP 200, temperature ... C, hours=120
```

### Troubleshooting

- **Port busy:** close the serial monitor and anything else holding the USB port.
- **esptool cannot connect:** hold BOOT, press and release RESET, release BOOT and retry. If the link is unstable, use `--baud 115200`.
- **Black screen and ROM watchdog resets:** check the `waveshare-lcd5b` profile and rewrite the bootloader with DIO using the first-write command.
- **`config.json` error:** fix the field reported by `weather-config-check` and upload the whole file again.
- **`partition "config" could not be found`:** the partition table lacks the entry. Restore the bootloader, table and application from one build, then upload the JSON.
- **No Wi-Fi:** check the network name, password and that the network is 2.4 GHz, then upload the configuration again.
- **Wi-Fi works but HTTPS fails:** check access to NTP, DNS and Open-Meteo.

## Flash from the browser

Open [https://shaposhnikoff.github.io/esp32-weather-station/](https://shaposhnikoff.github.io/esp32-weather-station/)
in Chrome or Edge on a computer, connect the board over USB, fill in the Wi-Fi
and station settings and press the button. Nothing needs to be installed.

The settings go from the page straight to the board, into the `config` partition
as a plain `config.json`. They are not sent anywhere, and the published firmware
contains no passwords. Anyone with physical access to the board can read them
from its flash.

The page configures Wi-Fi, the location and timezone, brightness and the weather
polling intervals. It is built by GitHub Actions on every push to `main` and is
published after Pages is turned on once: **Settings → Pages → Source:
GitHub Actions**. Every build also has a `web-flasher` artifact with the same
page.

To build the page yourself, run `make web` and `make web-serve` (needs
PlatformIO and Node.js 22).

## How it works

On boot the firmware mounts the read-only config partition and validates the whole `config.json`. With a valid file it applies the time zone, brings up the CH422G expander, LCD and GT911, allocates the RGB565 frame buffer in PSRAM and starts LVGL. The 800 × 480 layout is scaled to 1000 × 600 and centred on the 1024 × 600 panel.

In `weather` mode the UI first shows the location-matched cache. A background worker connects to Wi-Fi, syncs the clock over NTP for certificate checks, fetches Open-Meteo over verified HTTPS, validates the response, saves the cache atomically at the configured interval and passes a copied snapshot to the UI through a bounded queue. On failure the last snapshot stays and a retry is scheduled.

Mermaid diagrams: [station runtime](docs/diagrams/station-flow.md), [weather data](docs/diagrams/weather-data-flow.md), [UI](docs/diagrams/weather-ui-flow.md).

## Testing and status

```sh
uv tool run --python 3.12 --from cmake==3.30.5 \
  --with ninja==1.11.1.3 ctest --test-dir build-desktop --output-on-failure
```

The 15 registered tests are: five network worker scenarios, six weather data groups (fixture, incomplete, malformed, time, policy, cache), the configuration validator, the UI at 800 × 480 and 1024 × 600, and an LVGL configuration guard. Network tests replace only the libcurl transport; they do not emulate the ESP32 radio.

The final build was written to the board: image hashes, DIO boot, 8 MB PSRAM, Wi-Fi and HTTP 200 from Open-Meteo were checked, and the owner confirmed the weather screen. Long-term stability, touch calibration at all four corners and radio drop-outs under load are not verified yet.

OTA updates are **not implemented**. Dual-slot Wi-Fi OTA with rollback is listed in [tasks/todo.md](tasks/todo.md). Detailed build results are in [docs/release.md](docs/release.md).

## Project layout

| Path | Contents |
| --- | --- |
| `firmware/main/`, `include/` | ESP32 startup, drivers and board profile |
| `components/weather_data/` | Data model, Open-Meteo parsing, time, cache and retry policy |
| `components/weather_app/` | Validation of the single configuration file |
| `components/weather_ui/`, `assets/` | Shared UI, icons, fonts and landscapes |
| `desktop/`, `fixtures/`, `tests/` | SDL2 preview, demo data and tests |
| `tools/` | Config validator, provisioning helper, asset generators |

| Document | Contents |
| --- | --- |
| [deployment.md](docs/deployment.md) | Build, configuration, flashing and recovery |
| [hardware.md](docs/hardware.md) | Board profile, pins, timings and memory |
| [board-handoff.md](docs/board-handoff.md) | Working display settings for reuse in another project |
| [weather-data.md](docs/weather-data.md) | Weather data contract |
| [release.md](docs/release.md) | Detailed build results and limits |
| [acceptance.md](docs/acceptance.md) | Acceptance evidence |
| [handoff.md](docs/handoff.md) | Development history and stage handoffs |
| [DESIGN.md](DESIGN.md) | Layout, colour tokens and interaction rules |

## Data, assets and license

Weather data comes from **Open-Meteo**; the attribution is shown on the «О данных» (About data) screen. The moon phase uses the SunCalc method. The landscapes and weather icons were made for this project. JetBrains Mono is distributed under the SIL OFL. Details and third-party license texts: [third-party-licenses.md](docs/third-party-licenses.md), [assets/README.md](assets/README.md).

The repository does not include a license file for the project's own code yet.
