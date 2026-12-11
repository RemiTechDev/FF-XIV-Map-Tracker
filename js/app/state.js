import { loadAppData } from "../storage.js";

export const state = {
    appData: loadAppData(),
    editingSessionId: null
};