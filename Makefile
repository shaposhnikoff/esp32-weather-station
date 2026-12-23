CMAKE = uv tool run --python 3.12 --from cmake==3.30.5 --with ninja==1.11.1.3 cmake
PIO ?= pio
BOARD ?= waveshare-lcd5b

.PHONY: firmware desktop preview clean-firmware web web-firmware web-site web-serve test-web

firmware:
	$(PIO) run -e $(BOARD) -j 1

desktop:
	$(CMAKE) -S . -B build-desktop -DWEATHER_DESKTOP=ON -DWEATHER_PREVIEW_NATIVE=OFF -DCMAKE_PREFIX_PATH=/opt/homebrew
	$(CMAKE) --build build-desktop -j 8

preview: desktop
	./build-desktop/weather-preview

clean-firmware:
	$(PIO) run -e $(BOARD) -t clean

web: web-firmware web-site
# The web build reads a raw config.json from the config partition (no LittleFS).
web-firmware:
	$(PIO) run -e web-flasher -j 1

web/node_modules: web/package-lock.json
	cd web && npm ci --no-audit --no-fund
	touch web/node_modules
web-site: web/node_modules
	cd web && node build.mjs
test-web: web/node_modules
	cd web && npm test
web-serve:
	python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/web
