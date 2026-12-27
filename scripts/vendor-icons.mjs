// Builds a Mermaid icon pack from Google's Material Symbols (Rounded) SVGs.
// Run from the repo root; needs only Node and git.

import {execFileSync, spawn} from "node:child_process";
import {mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createInterface} from "node:readline";

const url = "https://github.com/google/material-design-icons";
const ref = "10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7";
const dir = mkdtempSync(join(tmpdir(), "symbols-"));
const git = (args, input) => execFileSync("git", ["-C", dir, ...args], {
    input, encoding: "utf8", maxBuffer: 1 << 28,
});

try {
    console.log("Fetching Material Symbols repository metadata...");
    // Fetch the folder listings of one commit, but no file contents yet.
    git(["init", "-q"]);
    git(["remote", "add", "origin", url]);
    git(["fetch", "-q", "--depth=1", "--filter=blob:none", "origin", ref]);

    const entries = git(["show", `${ref}:variablefont/MaterialSymbolsRounded[FILL,GRAD,opsz,wght].codepoints`])
        .trim().split("\n").map(line => line.trim().split(" "));

    // Find each icon's default SVG. The listing is huge, so read it as a stream.
    const oids = new Map(); // name -> git object ID
    const listing = spawn("git", ["-C", dir, "ls-tree", "-r", ref, "symbols/web"]);
    for await (const line of createInterface({input: listing.stdout})) {
        const match = line.match(/ blob (\w+)\tsymbols\/web\/(\w+)\/materialsymbolsrounded\/\2_24px\.svg$/);
        if (match) oids.set(match[2], match[1]);
    }

    console.log(`Downloading SVG data for ${oids.size} icons...`);
    // Download all of those files in a single batch.
    git(["-c", "fetch.negotiationAlgorithm=noop", "fetch", "-q", "--no-tags",
        "--no-write-fetch-head", "--filter=blob:none", "--stdin", "origin"],
        [...oids.values()].join("\n"));

    // Older alias names have no SVG, but share a codepoint with one that does.
    const own = new Map(); // name -> SVG body
    const shared = new Map(); // codepoint -> SVG body
    for (const [name, codepoint] of entries) {
        if (!oids.has(name)) continue;
        const svg = git(["cat-file", "blob", oids.get(name)]);
        const body = `<g fill="currentColor">${svg.match(/<path[^>]*\/>/g).join("")}</g>`;
        own.set(name, body);
        shared.set(codepoint, body);
    }

    console.log("Building icon pack...");
    const icons = Object.fromEntries(entries
        .filter(([, codepoint]) => shared.has(codepoint))
        .map(([name, codepoint]) => [name, {body: own.get(name) ?? shared.get(codepoint)}]));
    writeFileSync("src/material-symbols/icons.json",
        JSON.stringify({prefix: "fa", top: -960, width: 960, height: 960, icons}));
    console.log(`Saved ${Object.keys(icons).length} of ${entries.length} names`);
} finally {
    rmSync(dir, {recursive: true, force: true});
}
