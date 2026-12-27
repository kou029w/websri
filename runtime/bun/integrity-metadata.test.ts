import { expect, test } from "bun:test";
import { createIntegrityMetadata, importPublicKey } from "../../src/index.ts";

test("createIntegrityMetadata()", async () => {
  const res = new Response("Hello, world!");
  const data = await res.arrayBuffer();
  const integrityMetadata = await createIntegrityMetadata("sha256", data);

  expect(integrityMetadata.toString()).toBe(
    "sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
  );
});

test("createIntegrityMetadata() with Ed25519 public key", async () => {
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "OKP",
      crv: "Ed25519",
      x: "JrQLj5P_89iXES9-vFgrIy29clF9CC_oPPsw3c5D0bs",
    },
    "Ed25519",
    true,
    ["verify"],
  );
  const integrityMetadata = await createIntegrityMetadata(publicKey);

  expect(integrityMetadata.toString()).toBe(
    "ed25519-JrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=",
  );
});

test("importPublicKey()", async () => {
  const integrity = "ed25519-JrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=";
  const publicKey = await importPublicKey(integrity);
  const integrityMetadata = await createIntegrityMetadata(publicKey);

  expect(integrityMetadata.toString()).toBe(integrity);
});
