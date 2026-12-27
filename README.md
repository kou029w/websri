# websri

[![NPM Version](https://img.shields.io/npm/v/websri)](https://www.npmjs.com/package/websri) [![jsDocs.io](https://img.shields.io/badge/jsDocs.io-reference-blue)](https://www.jsdocs.io/package/websri)

`websri` is a universal Subresource Integrity (SRI) utility for Node.js, browsers, Cloudflare Workers, Deno, Bun, and other web-compatible runtimes.

## Usage

Install package:

```sh
# npm
npm install websri

# pnpm
pnpm add websri

# yarn
yarn add websri

# bun
bun add websri

# deno
deno add websri
```

[Integrity Metadata](https://www.w3.org/TR/SRI/#integrity-metadata):

```ts
import { createIntegrityMetadata } from "websri";

const res = new Response("Hello, world!");
const data = await res.arrayBuffer();
const integrityMetadata = await createIntegrityMetadata("sha256", data);

console.log(integrityMetadata.toString());
// sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=
```

### Signature-based Integrity

[Signature-based Integrity](https://wicg.github.io/signature-based-sri/) with an Ed25519 public key:

```ts
import { createIntegrityMetadata, IntegrityMetadataSet } from "websri";

const { publicKey } = await crypto.subtle.generateKey("Ed25519", true, [
  "sign",
  "verify",
]);
const signatureMetadata = await createIntegrityMetadata(publicKey);

console.log(signatureMetadata.toString());
// ed25519-[base64-encoded public key]

const set = new IntegrityMetadataSet([
  "sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
  signatureMetadata,
]);

set.hashes; // sha256-...
set.signatures; // ed25519-...
```

Import the public key to verify a signature:

```ts
import { importPublicKey } from "websri";

for (const integrityMetadata of set.signatures) {
  const publicKey = await importPublicKey(integrityMetadata);
  await crypto.subtle.verify("Ed25519", publicKey, signature, data);
}
```

`websri` handles integrity metadata only. `match()` compares public keys and does not verify the `Signature` header of a response. If both `hashes` and `signatures` are non-empty, a resource is required to satisfy both.

## Documentation

[API Reference](https://www.jsdocs.io/package/websri)

## FAQ

### What is Subresource Integrity?

[Subresource Integrity (SRI)](https://www.w3.org/TR/SRI/) is a security feature that allows user agents to verify that a fetched resource has not been manipulated unexpectedly.

## License

`websri` is released under the MIT License.
