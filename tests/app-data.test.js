import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { MAPS_DATABASE } from "../js/mapsData.js";
import {
    addSession,
    createDefaultAppData,
    deleteSession,
    loadAppData,
    replaceAppData,
    setSettings,
    updateSession
} from "../js/storage.js";
import {
    aggregateByMap,
    calculateTotals,
    filterSessions,
    sessionProfit
} from "../js/calculations.js";

const APP_KEY = "FFXIV_MAP_TRACKER_APP_V4";
const LEGACY_DATA_KEY = "FFXIV_MAP_TRACKER_DATA_V3";
const storage = new Map();

globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key),
    clear: () => storage.clear()
};

const firstMap = MAPS_DATABASE[0];
const portalMap = MAPS_DATABASE.find(map => map.portalEligible);
const noPortalMap = MAPS_DATABASE.find(map => !map.portalEligible);

function makeSession(overrides = {}) {
    return {
        date: "2026-12-10",
        mapId: portalMap.id,
        maps: 2,
        portals: 1,
        clears: 1,
        earnedGil: 1200,
        spentGil: 200,
        ...overrides
    };
}

beforeEach(() => localStorage.clear());

describe("persistent application data", () => {
    it("creates a clean V4 state and saves added, edited, and deleted sessions", () => {
        const defaults = createDefaultAppData();
        assert.equal(defaults.schemaVersion, 4);
        assert.deepEqual(defaults.sessions, []);

        const added = addSession(defaults, makeSession({ mapId: firstMap.id }));
        assert.equal(added.sessions.length, 1);
        assert.equal(added.sessions[0].mapId, firstMap.id);
        assert.deepEqual(JSON.parse(localStorage.getItem(APP_KEY)), added);

        const sessionId = added.sessions[0].id;
        const updated = updateSession(added, sessionId, { earnedGil: 2500, note: "Updated" });
        assert.equal(updated.sessions[0].earnedGil, 2500);
        assert.equal(updated.sessions[0].note, "Updated");

        const deleted = deleteSession(updated, sessionId);
        assert.deepEqual(deleted.sessions, []);
        assert.deepEqual(JSON.parse(localStorage.getItem(APP_KEY)), deleted);
    });

    it("migrates V3 aggregate values into a marked legacy session", () => {
        localStorage.setItem(LEGACY_DATA_KEY, JSON.stringify({
            [firstMap.id]: {
                num_maps: 3,
                num_portals: 2,
                num_clears: 1,
                earned_gil: 4500
            }
        }));

        const migrated = loadAppData();
        assert.equal(migrated.schemaVersion, 4);
        assert.equal(migrated.sessions.length, 1);
        assert.equal(migrated.sessions[0].source, "legacy-v3");
        assert.equal(migrated.sessions[0].maps, 3);
        assert.equal(migrated.sessions[0].spentGil, 0);
        assert.deepEqual(JSON.parse(localStorage.getItem(APP_KEY)), migrated);
    });

    it("normalizes imported backup data and rejects an invalid schema", () => {
        const imported = replaceAppData({
            schemaVersion: 4,
            settings: { language: "ENG", compactMode: true },
            sessions: [
                { id: "valid", ...makeSession({ maps: -2, earnedGil: 450 }) },
                { id: "unknown", mapId: "not-a-real-map", maps: 1 }
            ]
        });

        assert.equal(imported.settings.language, "ENG");
        assert.equal(imported.settings.compactMode, true);
        assert.equal(imported.sessions.length, 1);
        assert.equal(imported.sessions[0].maps, 0);
        assert.throws(() => replaceAppData({ schemaVersion: 3, sessions: [] }), /valid FFXIV Map Tracker V4 backup/);
    });

    it("persists settings and clamps invalid session values during normalization", () => {
        const data = createDefaultAppData();
        const withSession = addSession(data, makeSession({
            earnedGil: Number.POSITIVE_INFINITY,
            spentGil: -5
        }));
        const withSettings = setSettings(withSession, { language: "FR", compactMode: true });

        assert.equal(withSettings.sessions[0].earnedGil, 0);
        assert.equal(withSettings.sessions[0].spentGil, 0);
        assert.equal(withSettings.settings.language, "FR");
        assert.equal(JSON.parse(localStorage.getItem(APP_KEY)).settings.compactMode, true);
    });
});

describe("tracker calculations", () => {
    it("calculates totals using portal-eligible maps as the portal-rate denominator", () => {
        const totals = calculateTotals([
            makeSession(),
            makeSession({ mapId: noPortalMap.id, maps: 2, portals: 0, clears: 0, earnedGil: 300, spentGil: 100 })
        ]);

        assert.equal(totals.totalMaps, 4);
        assert.equal(totals.portalEligibleMaps, 2);
        assert.equal(totals.portalRate, 50);
        assert.equal(totals.clearRate, 100);
        assert.equal(totals.profitGil, 1200);
        assert.equal(totals.avgProfitPerMap, 300);
    });

    it("aggregates results by map and calculates per-session profit", () => {
        const sessions = [makeSession(), makeSession({ earnedGil: 500, spentGil: 700 })];
        const row = aggregateByMap(sessions).find(entry => entry.mapId === portalMap.id);

        assert.equal(row.maps, 4);
        assert.equal(row.portals, 2);
        assert.equal(row.profitGil, 800);
        assert.equal(sessionProfit(sessions[1]), -200);
    });

    it("filters by map level and recent date without including undated legacy rows", () => {
        const today = new Date();
        const recentDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        const sessions = [
            makeSession({ date: recentDate }),
            makeSession({ date: null }),
            makeSession({ mapId: noPortalMap.id, date: recentDate })
        ];
        const recentAtLevel = portalMap.level === noPortalMap.level
            ? [sessions[0], sessions[2]]
            : [sessions[0]];

        assert.deepEqual(filterSessions(sessions, { period: "7", level: String(portalMap.level) }), recentAtLevel);
        assert.deepEqual(filterSessions(sessions, { period: "ALL", level: String(noPortalMap.level) }),
            noPortalMap.level === portalMap.level ? [sessions[0], sessions[1], sessions[2]] : [sessions[2]]);
    });
});