// Manage works at its own address only. Run: node developers/tests/address.test.cjs
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { JSDOM, VirtualConsole } = require(process.env.JSDOM || "jsdom"), root = path.resolve(__dirname, "..");
const HOME = "https://developers.lydiacrm.duckdns.org/developers/manage.html", html = fs.readFileSync(path.join(root, "manage.html"), "utf8").replace(/<script src="[^"]+"><\/script>/g, "");
const open = (url) => { const went = [], console_ = new VirtualConsole(); console_.on("jsdomError", (e) => went.push(e.message)); const d = new JSDOM(html, { url, runScripts: "outside-only", virtualConsole: console_ }); d.window.eval(fs.readFileSync(path.join(root, "manage.js"), "utf8")); return { d: d.window.document, went }; };
const old = open("https://w0l1-stack.github.io/LydiaCRM-website/developers/manage.html#incoming");
assert.equal(old.d.querySelector("#signin-status a").href, HOME + "#incoming");
assert.ok(old.went.some((m) => /navigation/i.test(m)), "the old address sends people on");
assert.ok(old.d.querySelector("#signin-form button").disabled && old.d.querySelector("#mfa-form button").disabled, "nobody can sign in at the old address");
for (const url of [HOME, "https://notgithub.io.example.test/developers/manage.html"]) { const now = open(url); assert.equal(now.d.querySelector("#signin-form button").disabled, false, url); assert.deepEqual(now.went, []); }
console.log("PASS Manage signs in at its own address, and the old one only sends people on");
