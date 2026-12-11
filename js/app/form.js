import { MAPS_DATABASE, getMapById, getMapLevels } from "../mapsData.js";
import { t } from "../i18n.js";
import { $, elements } from "./dom.js";
import { currentLang, today } from "./helpers.js";
import { state } from "./state.js";

function populateMapSelect() {
    elements.mapSelect.innerHTML = "";
    for (const map of MAPS_DATABASE) {
        const option = document.createElement("option");
        option.value = map.id;
        option.textContent = `[Lv.${map.level}] ${map.name} · ${map.type}`;
        elements.mapSelect.appendChild(option);
    }
}

function populateLevelFilter() {
    const selected = elements.statsLevel.value || "ALL";
    elements.statsLevel.innerHTML = `<option value="ALL" data-i18n="allLevels">${t(currentLang(), "allLevels")}</option>`;
    for (const level of getMapLevels()) {
        const option = document.createElement("option");
        option.value = String(level);
        option.textContent = `Lv. ${level}`;
        elements.statsLevel.appendChild(option);
    }
    elements.statsLevel.value = [...elements.statsLevel.options].some(option => option.value === selected)
        ? selected
        : "ALL";
}

function updateMapFormState() {
    const map = getMapById(elements.mapSelect.value);
    if (!map) return;
    elements.mapMetaBadge.textContent = `Lv.${map.level} · ${map.type}${map.portalEligible ? " · Portal" : ""}`;
    elements.mapHelp.textContent = map.portalEligible
        ? `${map.dungeon ?? "Treasure dungeon"} · portal eligible`
        : "No treasure dungeon portal for this map.";
    elements.portals.disabled = !map.portalEligible;
    elements.clears.disabled = !map.portalEligible;
    if (!map.portalEligible) {
        elements.portals.value = "0";
        elements.clears.value = "0";
    }
}

function setFormError(message = "") {
    elements.formError.textContent = message;
    elements.formError.hidden = !message;
}

function readForm() {
    const map = getMapById(elements.mapSelect.value);
    const session = {
        date: elements.calendar.value,
        mapId: elements.mapSelect.value,
        maps: Number(elements.maps.value),
        portals: Number(elements.portals.value),
        clears: Number(elements.clears.value),
        earnedGil: Number(elements.earned.value),
        spentGil: Number(elements.spent.value),
        note: elements.note.value.trim()
    };

    if (!map) {
        throw new Error("Select a valid map.");
    }

    if (!session.date) {
        throw new Error("Select a date.");
    }

    if (!Number.isInteger(session.maps) || session.maps < 1) {
        throw new Error("Maps completed must be at least 1.");
    }

    const numericValues = [
        session.portals,
        session.clears,
        session.earnedGil,
        session.spentGil
    ];

    if (!numericValues.every(value => Number.isFinite(value) && value >= 0)) {
        throw new Error("Values cannot be negative.");
    }

    if (!Number.isInteger(session.portals) || !Number.isInteger(session.clears)) {
        throw new Error("Portals and clears must be whole numbers.");
    }

    if (!map.portalEligible && (session.portals > 0 || session.clears > 0)) {
        throw new Error("This map does not have a treasure dungeon portal.");
    }

    if (session.portals > session.maps) {
        throw new Error("Portals cannot exceed completed maps in one session.");
    }

    if (session.clears > session.portals) {
        throw new Error("Dungeon clears cannot exceed opened portals.");
    }

    return session;
}

function resetForm() {
    state.editingSessionId = null;
    elements.form.reset();
    elements.calendar.value = today();
    elements.maps.value = "1";
    elements.portals.value = "0";
    elements.clears.value = "0";
    elements.earned.value = "0";
    elements.spent.value = "0";
    elements.saveSessionBtn.textContent = t(currentLang(), "addSession");
    $("#session-form-title").textContent = t(currentLang(), "addSession");
    elements.cancelEditBtn.hidden = true;
    setFormError();
    updateMapFormState();
}

function startEdit(sessionId) {
    const session = state.appData.sessions.find(row => row.id === sessionId);
    if (!session) return;
    state.editingSessionId = sessionId;
    elements.calendar.value = session.date ?? "";
    elements.mapSelect.value = session.mapId;
    elements.maps.value = String(session.maps);
    elements.portals.value = String(session.portals);
    elements.clears.value = String(session.clears);
    elements.earned.value = String(session.earnedGil);
    elements.spent.value = String(session.spentGil);
    elements.note.value = session.note ?? "";
    elements.saveSessionBtn.textContent = t(currentLang(), "saveChanges");
    $("#session-form-title").textContent = t(currentLang(), "saveChanges");
    elements.cancelEditBtn.hidden = false;
    updateMapFormState();
    location.hash = "#tracker";
    $("#tracker-form").scrollIntoView({ behavior: "smooth", block: "center" });
}

export {
    populateLevelFilter,
    populateMapSelect,
    readForm,
    resetForm,
    setFormError,
    startEdit,
    updateMapFormState
};