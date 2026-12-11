import { setSettings } from "../storage.js";
import { applyTranslations, t } from "../i18n.js";
import { resizeStatisticsCharts } from "../statistics/charts.js";
import { $, $$, elements } from "./dom.js";
import { populateLevelFilter, updateMapFormState } from "./form.js";
import { currentLang } from "./helpers.js";
import { renderAll } from "./tracker.js";
import { renderStatistics } from "./statistics.js";
import { state } from "./state.js";

function viewMeta(view) {
    const lang = currentLang();
    const meta = {
        PL: {
            tracker: ["DZIENNIK TREASURE MAP", "Tracker"],
            statistics: ["ANALIZA DANYCH", "Statystyki"],
            guide: ["JAK KORZYSTAĆ", "Poradnik"],
            about: ["PROJEKT", "O aplikacji"]
        },
        ENG: {
            tracker: ["TREASURE JOURNAL", "Tracker"],
            statistics: ["DATA ANALYTICS", "Statistics"],
            guide: ["HOW TO USE", "Guide"],
            about: ["PROJECT", "About"]
        },
        FR: {
            tracker: ["JOURNAL DE CARTES", "Suivi"],
            statistics: ["ANALYSE DES DONNÉES", "Statistiques"],
            guide: ["MODE D'EMPLOI", "Guide"],
            about: ["PROJET", "À propos"]
        }
    };
    return meta[lang]?.[view] ?? meta.ENG[view];
}

function closeMobileMenu() {
    elements.sidebar.classList.remove("open");
    elements.mobileBackdrop.hidden = true;
}

function showView(view) {
    const valid = ["tracker", "statistics", "guide", "about"].includes(view) ? view : "tracker";
    $$('[data-view-panel]').forEach(panel => {
        const active = panel.dataset.viewPanel === valid;
        panel.hidden = !active;
        panel.classList.toggle("active", active);
    });
    $$(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.view === valid));
    const [eyebrow, title] = viewMeta(valid);
    $("#view-eyebrow").textContent = eyebrow;
    $("#view-title").textContent = title;
    closeMobileMenu();
    if (valid === "statistics") {
        requestAnimationFrame(() => {
            renderStatistics();
            resizeStatisticsCharts();
        });
    }
}

function applyLanguage(lang) {
    state.appData = setSettings(state.appData, { language: lang });
    elements.language.value = lang;
    applyTranslations(lang);
    populateLevelFilter();
    updateMapFormState();
    elements.saveSessionBtn.textContent = state.editingSessionId
        ? t(lang, "saveChanges")
        : t(lang, "addSession");
    renderAll();
    showView((location.hash || "#tracker").slice(1));
}

function setCompactMode(enabled) {
    document.body.classList.toggle("overlay-mode", enabled);
    elements.compactExit.hidden = !enabled;
    state.appData = setSettings(state.appData, { compactMode: enabled });
    if (enabled && location.hash !== "#tracker") {
        location.hash = "#tracker";
    }
}

function openMobileMenu() {
    elements.sidebar.classList.add("open");
    elements.mobileBackdrop.hidden = false;
}

export { applyLanguage, closeMobileMenu, openMobileMenu, setCompactMode, showView };