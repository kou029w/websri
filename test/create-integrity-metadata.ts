import assert from "node:assert";
import { test } from "node:test";
import { createIntegrityMetadata, IntegrityMetadata } from "../src/index.ts";

test("instantiate a new IntegrityMetadata", async function () {
  const res = new Response("Hello, world!");
  const data = await res.arrayBuffer();
  const integrityMetadata = await createIntegrityMetadata("sha256", data);

  assert(integrityMetadata instanceof IntegrityMetadata);
});

test("instantiate with the specified hash algorithm and ArrayBuffer", async function () {
  const res = new Response("Hello, world!");
  const data = await res.arrayBuffer();
  const integrityMetadata = await createIntegrityMetadata("sha256", data);

  assert.deepEqual(integrityMetadata, {
    alg: "sha256",
    val: "MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
    opt: [],
  });
});

const publicKeyBase64 = "JrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=";

async function importPublicKey(extractable: boolean): Promise<CryptoKey> {
  const raw = Uint8Array.from(atob(publicKeyBase64), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("raw", raw, "Ed25519", extractable, [
    "verify",
  ]);
}

test("instantiate with Ed25519 public key", async function () {
  const integrityMetadata = await createIntegrityMetadata(
    await importPublicKey(true),
  );

  assert(integrityMetadata instanceof IntegrityMetadata);
  assert.deepEqual(integrityMetadata, {
    alg: "ed25519",
    val: publicKeyBase64,
    opt: [],
  });
});

test("instantiate with Ed25519 public key and options", async function () {
  const integrityMetadata = await createIntegrityMetadata(
    await importPublicKey(true),
    ["foo", "bar"],
  );

  assert.strictEqual(
    integrityMetadata.toString(),
    `ed25519-${publicKeyBase64}?foo?bar`,
  );
});

test("reject if the public key is not extractable", async function () {
  const publicKey = await importPublicKey(false);

  await assert.rejects(createIntegrityMetadata(publicKey));
});

test("reject if the key is an Ed25519 private key", async function () {
  const keyPair = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);
  assert("privateKey" in keyPair);

  await assert.rejects(createIntegrityMetadata(keyPair.privateKey), TypeError);
});

test("reject if the key is not an Ed25519 key", async function () {
  const { publicKey } = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );

  await assert.rejects(createIntegrityMetadata(publicKey), TypeError);
});
