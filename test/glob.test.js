import test from "node:test";
import assert from "node:assert/strict";
import { globToRegExp, matchesAny, matchesGlob } from "../src/glob.js";

test("glob matches files, nested paths and single characters", () => {
  assert.equal(matchesGlob("app.js", "*.js"), true);
  assert.equal(matchesGlob("js/app.js", "*.js"), false);
  assert.equal(matchesGlob("js/app.js", "**/*.js"), true);
  assert.equal(matchesGlob("js/lib/app.js", "**/*.js"), true);
  assert.equal(matchesGlob("js/app.css", "**/*.js"), false);
  assert.equal(matchesGlob("icons/a.png", "icons/*.png"), true);
  assert.equal(matchesGlob("icons/a.svg", "icons/?.png"), false);
});

test("matchesAny handles one or more patterns", () => {
  assert.equal(matchesAny("js/app.js", ["**/*.css", "**/*.js"]), true);
  assert.equal(matchesAny("js/app.map", ["**/*.js"]), false);
  assert.equal(globToRegExp("./js/**").test("js/app.js"), true);
});
