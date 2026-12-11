import { saveAppData } from "../storage.js";
import { formatNumber } from "../calculations.js";
import { getLocale } from "../i18n.js";
import { elements } from "./dom.js";
import { state } from "./state.js";

let toastTimer = null;

function currentLang() {
    return state.appData.settings.language || "PL";
}

function locale() {
    return getLocale(currentLang());
}

function money(value) {
    return formatNumber(value, locale());
}

function today() {
    return new Date().toISOString().slice(0, 10);
}

function showToast(message) {
    clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.hidden = false;
    toastTimer = setTimeout(() => {
        elements.toast.hidden = true;
    }, 3200);
}

function flashSaved() {
    const indicator = document.querySelector("#save-indicator");
    if (!indicator) return;
    indicator.style.opacity = ".45";
    setTimeout(() => {
        indicator.style.opacity = "1";
    }, 160);
}

function persist() {
    state.appData = saveAppData(state.appData);
    flashSaved();
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function truncate(value, length) {
    const text = String(value ?? "");
    return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

export { currentLang, escapeHtml, flashSaved, locale, money, persist, showToast, today, truncate };