const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const elements = {
    language: $("#language"),
    calendar: $("#calendar"),
    mapSelect: $("#map-select"),
    maps: $("#num-maps"),
    portals: $("#num-portals"),
    clears: $("#num-clears"),
    earned: $("#earned-gil"),
    spent: $("#spent-gil"),
    note: $("#session-note"),
    form: $("#tracker-form"),
    formError: $("#form-error"),
    saveSessionBtn: $("#save-session-btn"),
    cancelEditBtn: $("#cancel-edit-btn"),
    mapMetaBadge: $("#map-meta-badge"),
    mapHelp: $("#map-help"),
    mapTableBody: $("#map-table tbody"),
    historyBody: $("#history-table tbody"),
    historyEmpty: $("#history-empty"),
    mapTypeFilter: $("#map-type-filter"),
    statsPeriod: $("#stats-period"),
    statsLevel: $("#stats-level"),
    sidebar: $("#sidebar"),
    mobileBackdrop: $("#mobile-backdrop"),
    toast: $("#toast"),
    compactExit: $("#compact-exit-btn")
};

export { $, $$, elements };