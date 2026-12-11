import { getMapById } from "../mapsData.js";
import { aggregateByMap, calculateTotals, formatPercent, sessionProfit } from "../calculations.js";
import { t } from "../i18n.js";
import { $, elements } from "./dom.js";
import { currentLang, escapeHtml, locale, money, truncate } from "./helpers.js";
import { state } from "./state.js";
import { renderStatistics } from "./statistics.js";

function renderSummary(sessions = state.appData.sessions) {
    const totals = calculateTotals(sessions);
    $("#total-maps").textContent = money(totals.totalMaps);
    $("#total-portals").textContent = money(totals.totalPortals);
    $("#total-clears").textContent = money(totals.totalClears);
    $("#total-earned").textContent = money(totals.earnedGil);
    $("#total-spent").textContent = money(totals.spentGil);
    $("#total-profit").textContent = money(totals.profitGil);
    $("#portal-rate-hint").textContent = `${formatPercent(totals.portalRate, locale())} portal rate`;
    $("#clear-rate-hint").textContent = `${formatPercent(totals.clearRate, locale())} clear rate`;
}

function renderMapTable() {
    let rows = aggregateByMap(state.appData.sessions);
    const filter = elements.mapTypeFilter.value;
    if (filter === "PARTY") {
        rows = rows.filter(row => row.type === "Party");
    }

    if (filter === "SOLO") {
        rows = rows.filter(row => row.type === "Solo");
    }

    if (filter === "PORTAL") {
        rows = rows.filter(row => row.portalEligible);
    }
    rows.sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));

    elements.mapTableBody.innerHTML = rows.map(row => {
        const profitClass = row.profitGil > 0
            ? "number-positive"
            : row.profitGil < 0
                ? "number-negative"
                : "";

        const dungeonLabel = row.dungeon
            ?? (row.portalEligible ? "Portal eligible" : "No portal");

        return `<tr>
            <td class="map-name-cell">
                <strong>${escapeHtml(row.name)}</strong>
                <small>${escapeHtml(dungeonLabel)}</small>
            </td>
            <td>${row.level}</td>
            <td>${row.type}</td>
            <td>${money(row.maps)}</td>
            <td>${row.portalEligible ? money(row.portals) : "—"}</td>
            <td>${row.portalEligible ? formatPercent(row.portalRate, locale()) : "—"}</td>
            <td>${row.portalEligible ? money(row.clears) : "—"}</td>
            <td>${money(row.earnedGil)}</td>
            <td>${money(row.spentGil)}</td>
            <td class="${profitClass}">${money(row.profitGil)}</td>
        </tr>`;
    }).join("");
}

function renderHistory() {
    const sessions = [...state.appData.sessions].sort((a, b) => {
        const dateA = a.date ?? "0000-00-00";
        const dateB = b.date ?? "0000-00-00";
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return String(b.createdAt).localeCompare(String(a.createdAt));
    });

    elements.historyEmpty.hidden = sessions.length > 0;
    elements.historyBody.innerHTML = sessions.map(session => {
        const map = getMapById(session.mapId);
        const profit = sessionProfit(session);
        const profitClass = profit > 0
            ? "number-positive"
            : profit < 0
                ? "number-negative"
                : "";

        const legacyBadge = session.source === "legacy-v3"
            ? '<span class="legacy-badge">legacy</span>'
            : "";

        const note = session.note
            ? `<small title="${escapeHtml(session.note)}">${escapeHtml(truncate(session.note, 46))}</small>`
            : "";

        return `<tr>
            <td>${session.date ?? "—"}${legacyBadge}</td>
            <td class="map-name-cell">
                <strong>${escapeHtml(map?.name ?? session.mapId)}</strong>
                ${note}
            </td>
            <td>${money(session.maps)}</td>
            <td>${map?.portalEligible ? money(session.portals) : "—"}</td>
            <td>${map?.portalEligible ? money(session.clears) : "—"}</td>
            <td>${money(session.earnedGil)}</td>
            <td>${money(session.spentGil)}</td>
            <td class="${profitClass}">${money(profit)}</td>
            <td>
                <div class="table-actions">
                    <button type="button" class="mini-btn" data-action="edit" data-id="${session.id}">
                        ${t(currentLang(), "edit")}
                    </button>
                    <button type="button" class="mini-btn delete" data-action="delete" data-id="${session.id}">
                        ${t(currentLang(), "delete")}
                    </button>
                </div>
            </td>
        </tr>`;
    }).join("");
}

function renderAll() {
    renderSummary();
    renderMapTable();
    renderHistory();
    if (location.hash === "#statistics") renderStatistics();
}

export { renderAll, renderHistory, renderMapTable, renderSummary };