import assert from "node:assert/strict";
import test from "node:test";
import { detectStoreLogoFileType, isValidStoreLogoFilename } from "../src/lib/store-logo-file.ts";

test("detects valid PNG and JPEG content from bytes", () => {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  const jpeg = Buffer.from(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EH//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EH//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EH//2Q==",
    "base64",
  );

  assert.deepEqual(detectStoreLogoFileType(png), { extension: "png", mimeType: "image/png" });
  assert.deepEqual(detectStoreLogoFileType(jpeg), { extension: "jpg", mimeType: "image/jpeg" });
});

test("rejects SVG, renamed text, and incomplete image headers", () => {
  assert.equal(detectStoreLogoFileType(Buffer.from("<svg><script /></svg>")), null);
  assert.equal(detectStoreLogoFileType(Buffer.from("not really a png")), null);
  assert.equal(
    detectStoreLogoFileType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    null,
  );
});

test("accepts only random managed filenames and rejects path traversal", () => {
  assert.equal(isValidStoreLogoFilename(`${"a".repeat(48)}.png`), true);
  assert.equal(isValidStoreLogoFilename(`${"b".repeat(48)}.jpg`), true);
  assert.equal(isValidStoreLogoFilename("../../etc/passwd"), false);
  assert.equal(isValidStoreLogoFilename(`${"a".repeat(48)}.svg`), false);
  assert.equal(isValidStoreLogoFilename(`${"A".repeat(48)}.png`), false);
});
