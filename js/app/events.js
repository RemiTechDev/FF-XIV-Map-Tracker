import {
    addSession,
    clearAppData,
    createDefaultAppData,
    deleteSession,
    replaceAppData,
    updateSession
} from "../storage.js";
import { t } from "../i18n.js";
import { exportCsv } from "../export/csvExport.js";
import { exportJson, readJsonFile } from "../export/jsonExport.js";
import { exportExcel } from "../export/excelExport.js";
import { exportOds } from "../export/odsExport.js";
import { exportDataPackage } from "../export/bundleExport.js";
import { $, $$, elements } from "./dom.js";
import { applyLanguage, closeMobileMenu, openMobileMenu, setCompactMode, showView } from "./navigation.js";
import { readForm, resetForm, setFormError, startEdit, updateMapFormState } from "./form.js";
import { currentLang, persist, showToast } from "./helpers.js";
import { renderAll, renderMapTable } from "./tracker.js";
import { renderStatistics } from "./statistics.js";
import { state } from "./state.js";

async function runExport(button, action, successMessage) {
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "…";
    try {
        await action();
        showToast(successMessage);
    } catch (error) {
        console.error(error);
        showToast(`Export error: ${error.message}`);
    } finally {
        button.disabled = false;
        button.textContent = original;
    }
}

function wireEvents() {
    window.addEventListener("hashchange", () => {
        showView((location.hash || "#tracker").slice(1));
    });

    elements.language.addEventListener("change", event => {
        applyLanguage(event.target.value);
    });

    elements.mapSelect.addEventListener("change", updateMapFormState);
    elements.mapTypeFilter.addEventListener("change", renderMapTable);
    elements.statsPeriod.addEventListener("change", renderStatistics);
    elements.statsLevel.addEventListener("change", renderStatistics);

    elements.form.addEventListener("submit", event => {
        event.preventDefault();
        try {
            setFormError();
            const session = readForm();
            const wasEditing = Boolean(state.editingSessionId);
            if (state.editingSessionId) {
                state.appData = updateSession(state.appData, state.editingSessionId, session);
            } else {
                state.appData = addSession(state.appData, session);
            }
            renderAll();
            resetForm();
            showToast(wasEditing ? "Session updated." : "Session saved.");
        } catch (error) {
            setFormError(error.message);
        }
    });

    elements.cancelEditBtn.addEventListener("click", resetForm);

    elements.historyBody.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");
        if (!button) {
            return;
        }

        const id = button.dataset.id;

        if (button.dataset.action === "edit") {
            startEdit(id);
        }

        if (button.dataset.action === "delete") {
            if (!confirm("Delete this session?")) {
                return;
            }

            state.appData = deleteSession(state.appData, id);

            if (state.editingSessionId === id) {
                resetForm();
            }
            renderAll();
            showToast("Session deleted.");
        }
    });

    $("#reset-all-btn").addEventListener("click", () => {
        if (!confirm("This will permanently remove all locally stored tracker data. Continue?")) {
            return;
        }
        clearAppData();
        state.appData = createDefaultAppData();
        persist();
        applyLanguage(state.appData.settings.language);
        resetForm();
        renderAll();
        showToast("All tracker data was reset.");
    });

    $("#toggle-overlay-btn").addEventListener("click", () => {
        setCompactMode(!document.body.classList.contains("overlay-mode"));
    });
    elements.compactExit.addEventListener("click", () => setCompactMode(false));
    $("#mobile-menu-btn").addEventListener("click", openMobileMenu);
    elements.mobileBackdrop.addEventListener("click", closeMobileMenu);
    $$(".nav-link").forEach(link => link.addEventListener("click", closeMobileMenu));

    $("#export-csv-btn").addEventListener("click", event => {
        runExport(
            event.currentTarget,
            () => exportCsv(state.appData.sessions),
            t(currentLang(), "csvExported")
        );
    });

    $("#export-json-btn").addEventListener("click", event => {
        runExport(
            event.currentTarget,
            () => exportJson(state.appData),
            t(currentLang(), "jsonBackupExported")
        );
    });

    $("#export-ods-btn").addEventListener("click", event => {
        runExport(
            event.currentTarget,
            () => exportOds(state.appData),
            t(currentLang(), "odsExported")
        );
    });

    $("#export-xlsx-btn").addEventListener("click", event => {
        runExport(
            event.currentTarget,
            () => exportExcel(state.appData),
            t(currentLang(), "xlsxExported")
        );
    });

    $("#export-all-btn").addEventListener("click", event => {
        runExport(
            event.currentTarget,
            () => exportDataPackage(state.appData),
            t(currentLang(), "dataPackageExported")
        );
    });

    $("#import-json-btn").addEventListener("click", () => $("#import-json-file").click());
    $("#import-json-file").addEventListener("change", async event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) {
            return;
        }
        try {
            const imported = await readJsonFile(file);
            const sessionCount = imported.sessions?.length ?? 0;
            const confirmed = confirm(
                t(currentLang(), "restoreConfirm").replace("{count}", sessionCount)
            );

            if (!confirmed) {
                return;
            }
            state.appData = replaceAppData(imported);
            elements.language.value = state.appData.settings.language;
            applyLanguage(state.appData.settings.language);
            resetForm();
            renderAll();
            showToast(t(currentLang(), "backupRestored"));
        } catch (error) {
            console.error(error);
            showToast(`Import error: ${error.message}`);
        }
    });
}

export { wireEvents };