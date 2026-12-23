// The raw config.json the firmware reads straight from the "config" partition.
// The full JSON schema matches components/weather_app/weather_config.c.

export const CONFIG_ADDRESS = 0x610000;
export const CONFIG_SIZE = 4096; // one flash sector; the partition itself is 1 MiB

export const TIMEZONES = [
  ["Europe/Kyiv", "EET-2EEST,M3.5.0/3,M10.5.0/4"],
  ["Europe/London", "GMT0BST,M3.5.0/1,M10.5.0"],
  ["Europe/Berlin", "CET-1CEST,M3.5.0,M10.5.0/3"],
  ["Europe/Paris", "CET-1CEST,M3.5.0,M10.5.0/3"],
  ["Europe/Warsaw", "CET-1CEST,M3.5.0,M10.5.0/3"],
  ["Europe/Bucharest", "EET-2EEST,M3.5.0/3,M10.5.0/4"],
  ["America/New_York", "EST5EDT,M3.2.0,M11.1.0"],
  ["America/Chicago", "CST6CDT,M3.2.0,M11.1.0"],
  ["America/Denver", "MST7MDT,M3.2.0,M11.1.0"],
  ["America/Los_Angeles", "PST8PDT,M3.2.0,M11.1.0"],
  ["UTC", "UTC0"],
];

export class SettingsError extends Error {
  constructor(field, message) {
    super(message);
    this.field = field;
  }
}

const bytes = (text) => new TextEncoder().encode(text);

function integer(values, field, minimum, maximum) {
  const text = String(values[field]).trim();
  const value = Number(text);
  if (!/^\d+$/.test(text) || value < minimum || value > maximum) {
    throw new SettingsError(field, `Введите целое число от ${minimum} до ${maximum}`);
  }
  return value;
}

function number(values, field, minimum, maximum) {
  const text = String(values[field]).trim();
  const value = Number(text);
  if (text === "" || !Number.isFinite(value) || value < minimum || value > maximum) {
    throw new SettingsError(field, `Введите число от ${minimum} до ${maximum}`);
  }
  return value;
}

function hostname(text) {
  if (!text || text.length > 253) return false;
  let label = 0;
  let previous = "";
  for (const char of text) {
    if (char === ".") {
      if (!label || previous === "-") return false;
      label = 0;
    } else if (!/[a-zA-Z0-9-]/.test(char)) {
      return false;
    } else if ((!label && char === "-") || ++label > 63) {
      return false;
    }
    previous = char;
  }
  return !!previous && previous !== "-";
}

/** Validates the form values and returns the full config object. */
export function parseSettings(values) {
  const ssid = String(values.ssid);
  const ssidLength = bytes(ssid).length;
  if (ssidLength < 1 || ssidLength > 32 || ssid.includes("\0")) {
    throw new SettingsError("ssid", "Введите имя сети, не длиннее 32 байт (16 русских букв)");
  }
  const password = String(values.password);
  if (!/^([\x20-\x7e]{8,63}|[0-9a-f]{64})?$/i.test(password)) {
    throw new SettingsError(
      "password",
      "От 8 до 63 латинских символов. Для открытой сети оставьте поле пустым",
    );
  }
  const ntp_server = String(values.ntp_server).trim();
  if (!hostname(ntp_server)) {
    throw new SettingsError("ntp_server", "Введите имя сервера времени, например pool.ntp.org");
  }
  const name = String(values.name).trim();
  if (!name || name.length >= 32) {
    throw new SettingsError("name", "Введите название места");
  }
  const tz = TIMEZONES.find(([iana]) => iana === values.timezone);
  if (!tz) {
    throw new SettingsError("timezone", "Выберите часовой пояс");
  }
  if (!["weather", "demo", "diagnostics"].includes(values.mode)) {
    throw new SettingsError("mode", "Выберите режим");
  }
  const latitude = number(values, "latitude", -90, 90);
  const longitude = number(values, "longitude", -180, 180);
  const brightness = integer(values, "brightness", 0, 100);
  const update_seconds = integer(values, "update_seconds", 60, 86400);
  const request_timeout_ms = integer(values, "request_timeout_ms", 1000, 60000);
  const stale_after_seconds = integer(values, "stale_after_seconds", 60, 604800);
  if (stale_after_seconds < update_seconds) {
    throw new SettingsError("stale_after_seconds", "Порог устаревания не меньше интервала обновления");
  }
  const cache_write_seconds = integer(values, "cache_write_seconds", 60, 86400);

  return {
    schema_version: 1,
    mode: values.mode,
    wifi: { ssid, password, ntp_server },
    location: { name, latitude, longitude, timezone: tz[0], posix_timezone: tz[1] },
    display: { brightness, large_text: values.large_text != null },
    weather: { update_seconds, request_timeout_ms, stale_after_seconds, cache_write_seconds },
  };
}

/** Encodes the config.json, null-terminated and padded to one flash sector. */
export function encodeSettings(settings) {
  const json = bytes(JSON.stringify(settings));
  const block = new Uint8Array(CONFIG_SIZE).fill(0xff);
  if (json.length >= CONFIG_SIZE) throw new Error("Settings do not fit");
  block.set(json);
  block[json.length] = 0;
  return block;
}
