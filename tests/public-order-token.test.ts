import assert from "node:assert/strict";
import test from "node:test";
import {
  createPublicOrderToken,
  hashPublicOrderToken,
  isValidPublicOrderToken,
} from "../src/lib/public-order-token.ts";

test("public order tokens are random, URL-safe, and only persist as hashes", () => {
  const firstToken = createPublicOrderToken();
  const secondToken = createPublicOrderToken();
  const hash = hashPublicOrderToken(firstToken);

  assert.equal(firstToken.length, 43);
  assert.equal(isValidPublicOrderToken(firstToken), true);
  assert.notEqual(firstToken, secondToken);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, firstToken);
  assert.equal(hashPublicOrderToken(firstToken), hash);
});

test("public order token validation rejects malformed and guessable route values", () => {
  assert.equal(isValidPublicOrderToken("123"), false);
  assert.equal(isValidPublicOrderToken("../orders/1"), false);
  assert.equal(isValidPublicOrderToken("a".repeat(44)), false);
});
