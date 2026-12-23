import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CONFIG_ADDRESS, CONFIG_SIZE, encodeSettings, parseSettings, SettingsError } from "../settings.js";

const form = {
  mode: "weather", ssid: "Дача 2", password: "correct horse", ntp_server: "pool.ntp.org",
  name: "Киев", latitude: "50.45", longitude: "30.523", timezone: "Europe/Kyiv",
  brightness: "100", large_text: undefined, update_seconds: "900",
  request_timeout_ms: "15000", stale_after_seconds: "21600", cache_write_seconds: "1800",
};

test("valid form values become the full config object", () => {
  const settings = parseSettings(form);
  assert.equal(settings.schema_version, 1);
  assert.equal(settings.mode, "weather");
  assert.equal(settings.wifi.ssid, "Дача 2");
  assert.equal(settings.wifi.ntp_server, "pool.ntp.org");
  assert.equal(settings.location.name, "Киев");
  assert.equal(settings.location.timezone, "Europe/Kyiv");
  assert.equal(settings.location.posix_timezone, "EET-2EEST,M3.5.0/3,M10.5.0/4");
  assert.equal(settings.location.latitude, 50.45);
  assert.equal(settings.display.brightness, 100);
  assert.equal(settings.display.large_text, false);
  assert.equal(settings.weather.update_seconds, 900);
});

test("encoding is null-terminated JSON, padded to one sector", () => {
  const block = encodeSettings(parseSettings(form));
  assert.equal(block.length, CONFIG_SIZE);
  const end = block.indexOf(0);
  assert.ok(end > 0 && end < CONFIG_SIZE);
  const json = JSON.parse(new TextDecoder().decode(block.slice(0, end)));
  assert.equal(json.wifi.ssid, "Дача 2");
  assert.ok(block.slice(end + 1).every((byte) => byte === 0xff));
});

test("address matches the config partition in partitions.csv", () => {
  const table = readFileSync(new URL("../../partitions.csv", import.meta.url), "utf8");
  const row = table.split("\n").find((line) => line.startsWith("config,")).split(",");
  assert.equal(Number(row[3]), CONFIG_ADDRESS);
});

test("invalid values name their field", () => {
  const cases = [
    ["ssid", ""], ["ssid", "я".repeat(17)], ["password", "short"], ["password", "пароль-пароль"],
    ["ntp_server", ""], ["ntp_server", "bad/server"], ["name", ""], ["latitude", "91"],
    ["longitude", "-181"], ["brightness", "101"], ["update_seconds", "0"],
    ["request_timeout_ms", "999"], ["stale_after_seconds", "59"],
    ["cache_write_seconds", "59"],
  ];
  for (const [field, value] of cases) {
    assert.throws(
      () => parseSettings({ ...form, [field]: value }),
      (error) => error instanceof SettingsError && error.field === field,
      `${field}=${value}`,
    );
  }
  assert.equal(parseSettings({ ...form, password: "" }).wifi.password, "");
  assert.equal(parseSettings({ ...form, large_text: "on" }).display.large_text, true);
});
