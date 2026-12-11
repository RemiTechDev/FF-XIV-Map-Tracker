import { applyTranslations } from "./i18n.js";
import { elements } from "./app/dom.js";
import { wireEvents } from "./app/events.js";
import { populateLevelFilter, populateMapSelect, updateMapFormState } from "./app/form.js";
import { today } from "./app/helpers.js";
import { showView } from "./app/navigation.js";
import { state } from "./app/state.js";
import { renderAll } from "./app/tracker.js";

function init() {
    populateMapSelect();
    elements.language.value = state.appData.settings.language;
    applyTranslations(state.appData.settings.language);
    populateLevelFilter();
    elements.calendar.value = today();
    updateMapFormState();
    document.body.classList.toggle("overlay-mode", Boolean(state.appData.settings.compactMode));
    elements.compactExit.hidden = !state.appData.settings.compactMode;
    wireEvents();
    renderAll();
    const initialView = (location.hash || "#tracker").slice(1);
    showView(initialView);
}

init();
