import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createIntegrityMetadata,
  importPublicKey,
  IntegrityMetadata,
} from "../src/index.ts";

const integrity = "ed25519-JrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=";

test("import Ed25519 public key", async function () {
  const publicKey = await importPublicKey(integrity);

  assert.strictEqual(publicKey.type, "public");
  assert.strictEqual(publicKey.algorithm.name, "Ed25519");
  assert.deepEqual(publicKey.usages, ["verify"]);
});

test("accepts an IntegrityMetadata as input", async function () {
  const publicKey = await importPublicKey(new IntegrityMetadata(integrity));
  const integrityMetadata = await createIntegrityMetadata(publicKey);

  assert.strictEqual(integrityMetadata.toString(), integrity);
});

/** @see {@link https://wicg.github.io/signature-based-sri/#examples} */
test("the imported key can verify the example signature in the specification", async function () {
  const publicKey = await importPublicKey(integrity);
  const signature = Uint8Array.from(
    atob(
      "SbCdPUyjc0IBJjFbVRWs81ucEUcFz87b37nQ63d6kDW+/JvDmET6O5cSdwlddePvlwemLdaWFuY6pQGO+hrkAg==",
    ),
    (c) => c.charCodeAt(0),
  );
  const signatureBase = [
    '"unencoded-digest";sf: sha-256=:X48E9qOokqqrvdts8nOJRJN3OWDUoyWxBf7kbu9DBPE=:',
    '"@signature-params": ("unencoded-digest";sf);keyid="JrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=";tag="ed25519-integrity"',
  ].join("\n");
  const verify = (data: string) =>
    crypto.subtle.verify(
      "Ed25519",
      publicKey,
      signature,
      new TextEncoder().encode(data),
    );

  assert.strictEqual(await verify(signatureBase), true);
  assert.strictEqual(await verify(`${signatureBase} `), false);
});

test("reject if the integrity metadata is hash-based", async function () {
  await assert.rejects(
    importPublicKey("sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM="),
    TypeError,
  );
});

test("reject if the integrity metadata is invalid", async function () {
  await assert.rejects(importPublicKey(""), TypeError);
});

test("reject if the public key is not 32 bytes", async function () {
  await assert.rejects(importPublicKey("ed25519-AAAA"));
});
