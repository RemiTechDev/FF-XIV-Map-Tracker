import { calculateTotals, filterSessions, formatPercent } from "../calculations.js";
import { renderStatisticsCharts } from "../statistics/charts.js";
import { $, elements } from "./dom.js";
import { locale, money } from "./helpers.js";
import { state } from "./state.js";

function statsSessions() {
    return filterSessions(state.appData.sessions, {
        period: elements.statsPeriod.value,
        level: elements.statsLevel.value
    });
}

function renderStatistics() {
    const sessions = statsSessions();
    const totals = calculateTotals(sessions);
    $("#stats-portal-rate").textContent = formatPercent(totals.portalRate, locale());
    $("#stats-clear-rate").textContent = formatPercent(totals.clearRate, locale());
    $("#stats-avg-profit").textContent = money(Math.round(totals.avgProfitPerMap));
    $("#stats-profit").textContent = money(totals.profitGil);
    renderStatisticsCharts(sessions);
}

export { renderStatistics, statsSessions };