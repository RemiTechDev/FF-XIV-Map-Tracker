import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(path.join(projectRoot, "index.html"), "utf8");
const serviceWorker = readFileSync(path.join(projectRoot, "sw.js"), "utf8");
const deploymentBase = "/projects/ffxiv-map-tracker/";

function linkTags() {
    return [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag);
}

function attribute(tag, name) {
    return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
}

function localPathFor(href) {
    const url = new URL(href, `https://example.test${deploymentBase}`);
    assert.ok(url.pathname.startsWith(deploymentBase), `${href} must resolve inside the app deployment path`);
    return path.join(projectRoot, decodeURIComponent(url.pathname.slice(deploymentBase.length)));
}

function precachedAssets() {
    const assetList = serviceWorker.match(/const LOCAL_ASSETS = \[([\s\S]*?)\];/)?.[1];
    assert.ok(assetList, "service worker must declare its local precache assets");
    return [...assetList.matchAll(/"([^"]+)"/g)].map(([, asset]) => asset);
}

describe("favicon resources", () => {
    it("uses relative, versioned, available and precached tab icons", () => {
        const icons = linkTags().filter(tag => attribute(tag, "rel") === "icon");
        const faviconHrefs = [
            icons.find(tag => attribute(tag, "type") === "image/svg+xml"),
            icons.find(tag => attribute(tag, "sizes") === "any")
        ].map(tag => attribute(tag ?? "", "href"));
        const cached = precachedAssets();

        for (const href of faviconHrefs) {
            assert.ok(href, "both SVG and ICO tab icons must be declared");
            assert.ok(!href.startsWith("/"), `${href} must be relative to the app deployment`);
            assert.match(href, /\?v=[^&]+$/, `${href} must be versioned to refresh browser caches`);
            assert.ok(existsSync(localPathFor(href)), `${href} must point to an existing file`);
            assert.ok(cached.includes(href), `${href} must be included in the offline precache`);
        }
    });

    it("uses the existing relative PNG for Apple touch icon", () => {
        const tag = linkTags().find(candidate => attribute(candidate, "rel") === "apple-touch-icon");
        const href = attribute(tag ?? "", "href");

        assert.ok(href, "Apple touch icon must be declared");
        assert.ok(!href.startsWith("/"), `${href} must be relative to the app deployment`);
        assert.ok(href.endsWith(".png"), `${href} must use a supported PNG image`);
        assert.ok(existsSync(localPathFor(href)), `${href} must point to an existing file`);
        assert.ok(precachedAssets().includes(href), `${href} must be included in the offline precache`);
    });
});