/**
 * Represents the available hash algorithms used for Subresource Integrity.
 * @see {@link https://www.w3.org/TR/CSP2/#hash_algo}
 */
export type HashAlgorithm = "sha256" | "sha384" | "sha512";

/**
 * A constant object defining the supported hash algorithms and their corresponding string
 * representations for cryptographic operations. These algorithms are referenced by name when
 * working with hashing functions in Web Crypto APIs.
 */
export const supportedHashAlgorithms = {
  /** SHA-256 hash algorithm */
  sha256: "SHA-256",
  /** SHA-384 hash algorithm */
  sha384: "SHA-384",
  /** SHA-512 hash algorithm */
  sha512: "SHA-512",
} as const satisfies Record<HashAlgorithm, string>;

/**
 * Represents the available signature algorithms used for Signature-based Integrity.
 * @see {@link https://wicg.github.io/signature-based-sri/#parsing}
 */
export type SignatureAlgorithm = "ed25519";

/**
 * A constant object defining the supported signature algorithms and their corresponding string
 * representations in Web Crypto APIs.
 */
export const supportedSignatureAlgorithms = {
  /** Ed25519 signature algorithm */
  ed25519: "Ed25519",
} as const satisfies Record<SignatureAlgorithm, string>;

/**
 * A union type representing either an empty string or a valid hash algorithm.
 * The empty string is used when no hash algorithm is selected or is considered equal.
 */
export type PrioritizedHashAlgorithm = "" | HashAlgorithm;

/**
 * Function to prioritize two hash algorithms, returning the stronger or an empty string if both
 * are unsupported or equal.
 * @see {@link https://www.w3.org/TR/SRI/#dfn-getprioritizedhashfunction-a-b}
 * @param a The first hash algorithm to compare.
 * @param b The second hash algorithm to compare.
 * @returns The hash algorithm or an empty string if both algorithms are unsupported or equal.
 */
export type GetPrioritizedHashAlgorithm = (
  a: HashAlgorithm,
  b: HashAlgorithm,
) => PrioritizedHashAlgorithm;

/**
 * Function to prioritize two hash algorithms, returning the stronger or an empty string if both
 * are unsupported or equal.
 * @see {@link https://www.w3.org/TR/SRI/#dfn-getprioritizedhashfunction-a-b}
 * @param a The first hash algorithm to compare.
 * @param b The second hash algorithm to compare.
 * @returns The hash algorithm or an empty string if both algorithms are unsupported or equal.
 */
export function getPrioritizedHashAlgorithm(
  a: HashAlgorithm,
  b: HashAlgorithm,
): PrioritizedHashAlgorithm {
  if (a === b) return "";

  if (!(a in supportedHashAlgorithms)) {
    return b in supportedHashAlgorithms ? b : "";
  }

  if (!(b in supportedHashAlgorithms)) {
    return a in supportedHashAlgorithms ? a : "";
  }

  return a < b ? b : a;
}

function isSupportedAlgorithm(alg: string): boolean {
  return alg in supportedHashAlgorithms || alg in supportedSignatureAlgorithms;
}

/**
 * Regular expression for matching integrity metadata format.
 */
export const IntegrityMetadataRegex =
  /^(?<alg>sha256|sha384|sha512|ed25519)-(?<val>(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?)(?:[?](?<opt>[\x21-\x7e]*))?$/;

/**
 * Regular expression for separating integrity metadata.
 */
export const SeparatorRegex = /[^\x21-\x7e]+/;

/**
 * Represents the structure of integrity metadata used for validating resources with Subresource
 * Integrity.
 */
export type IntegrityMetadataLike = {
  /** Hash algorithm or signature algorithm */
  alg: PrioritizedHashAlgorithm | SignatureAlgorithm;
  /** The base64-encoded hash value of the resource, or the base64-encoded raw public key */
  val: string;
  /** Optional additional attributes */
  opt?: string[];
};

/**
 * Class representing integrity metadata, consisting of a hash algorithm and hash value, or a
 * signature algorithm and public key.
 */
export class IntegrityMetadata implements IntegrityMetadataLike {
  /** Hash algorithm or signature algorithm */
  alg: PrioritizedHashAlgorithm | SignatureAlgorithm;
  /** The base64-encoded hash value of the resource, or the base64-encoded raw public key */
  val: string;
  /** Optional additional attributes */
  opt: string[];

  /**
   * Creates an instance of `IntegrityMetadata` from a given object or string.
   * @param integrity The integrity metadata input, which can be a string or object.
   * @example
   * ```js
   * new IntegrityMetadata("sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=")
   * ```
   *
   * or
   *
   * ```js
   * new IntegrityMetadata({
   *   alg: "sha256",
   *   val: "MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
   * })
   * ```
   */
  constructor(integrity: IntegrityMetadataLike | string | null | undefined) {
    const integrityString =
      typeof integrity === "object" && integrity !== null
        ? IntegrityMetadata.stringify(integrity)
        : String(integrity ?? "").trim();

    const {
      alg = "",
      val = "",
      opt,
    } = IntegrityMetadataRegex.exec(integrityString)?.groups ?? {};

    this.alg = alg as PrioritizedHashAlgorithm | SignatureAlgorithm;
    this.val = val;
    this.opt = opt?.split("?") ?? [];
  }

  /**
   * Compares the current integrity metadata with another object or string.
   *
   * For signature algorithms, this only compares public keys. It does not verify any signature.
   * @param integrity The integrity metadata to compare with.
   * @returns `true` if the integrity metadata matches, `false` otherwise.
   * @example
   * ```js
   * integrityMetadata.match("sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=")
   * ```
   *
   * or
   *
   * ```js
   * integrityMetadata.match({
   *   alg: "sha256",
   *   val: "MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
   * })
   * ```
   */
  match(integrity: IntegrityMetadataLike | string | null | undefined): boolean {
    const { alg, val } = new IntegrityMetadata(integrity);
    if (!alg) return false;
    if (!val) return false;
    if (!isSupportedAlgorithm(alg)) return false;
    return alg === this.alg && val === this.val;
  }

  /**
   * Converts the integrity metadata into a string representation.
   * @returns The string representation of the integrity metadata.
   */
  toString(): string {
    return IntegrityMetadata.stringify(this);
  }

  /**
   * Converts the integrity metadata into a JSON string.
   * @returns The JSON string representation of the integrity metadata.
   */
  toJSON(): string {
    return this.toString();
  }

  /**
   * Static method to stringify an integrity metadata object.
   * @param integrity The integrity metadata object to stringify.
   * @returns The stringified integrity metadata.
   * @example
   * ```js
   * IntegrityMetadata.stringify({
   *   alg: "sha256",
   *   val: "MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
   * }) // "sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM="
   * ```
   */
  static stringify({ alg, val, opt = [] }: IntegrityMetadataLike): string {
    if (!alg) return "";
    if (!val) return "";
    if (!isSupportedAlgorithm(alg)) return "";
    return `${alg}-${[val, ...opt].join("?")}`;
  }
}

/**
 * Asynchronously creates an `IntegrityMetadata` object from a hash algorithm and data.
 * @param hashAlgorithm The hash algorithm to use (e.g., `sha256`).
 * @param data The data to hash (in `ArrayBuffer` format).
 * @param opt Optional additional attributes.
 * @returns A promise that resolves to an `IntegrityMetadata` object.
 * @example
 * ```js
 * const res = new Response("Hello, world!");
 * const data = await res.arrayBuffer();
 * const integrityMetadata = await createIntegrityMetadata("sha256", data);
 * ```
 */
export function createIntegrityMetadata(
  hashAlgorithm: HashAlgorithm,
  data: ArrayBuffer,
  opt?: string[],
): Promise<IntegrityMetadata>;
/**
 * Asynchronously creates an `IntegrityMetadata` object from an Ed25519 public key.
 * @see {@link https://wicg.github.io/signature-based-sri/}
 * @param publicKey The extractable Ed25519 public key.
 * @param opt Optional additional attributes.
 * @returns A promise that resolves to an `IntegrityMetadata` object.
 * @throws {TypeError} If the key is not an Ed25519 public key.
 * @example
 * ```js
 * const { publicKey } = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
 * const integrityMetadata = await createIntegrityMetadata(publicKey);
 * ```
 */
export function createIntegrityMetadata(
  publicKey: CryptoKey,
  opt?: string[],
): Promise<IntegrityMetadata>;
export async function createIntegrityMetadata(
  ...args:
    | [hashAlgorithm: HashAlgorithm, data: ArrayBuffer, opt?: string[]]
    | [publicKey: CryptoKey, opt?: string[]]
): Promise<IntegrityMetadata> {
  if (typeof args[0] !== "string") {
    const [publicKey, opt] = args as [CryptoKey, string[]?];
    return createSignatureIntegrityMetadata(publicKey, opt);
  }

  const [hashAlgorithm, data, opt = []] = args as [
    HashAlgorithm,
    ArrayBuffer,
    string[]?,
  ];
  const alg = hashAlgorithm.toLowerCase() as HashAlgorithm;

  if (!(alg in supportedHashAlgorithms)) {
    return new IntegrityMetadata("");
  }

  const hashAlgorithmIdentifier = supportedHashAlgorithms[alg];
  const arrayBuffer = await crypto.subtle.digest(hashAlgorithmIdentifier, data);
  const val = encodeBase64(arrayBuffer);
  const integrity = IntegrityMetadata.stringify({ alg, val, opt });

  return new IntegrityMetadata(integrity);
}

async function createSignatureIntegrityMetadata(
  publicKey: CryptoKey,
  opt: string[] = [],
): Promise<IntegrityMetadata> {
  if (
    publicKey.type !== "public" ||
    publicKey.algorithm.name !== supportedSignatureAlgorithms.ed25519
  ) {
    throw new TypeError("The key must be an Ed25519 public key.");
  }

  const val = encodeBase64(await crypto.subtle.exportKey("raw", publicKey));

  return new IntegrityMetadata({ alg: "ed25519", val, opt });
}

/**
 * Asynchronously imports the public key of signature-based integrity metadata as a `CryptoKey`,
 * which can be used with `crypto.subtle.verify()`.
 * @see {@link https://wicg.github.io/signature-based-sri/}
 * @param integrity The signature-based integrity metadata, which can be a string or object.
 * @returns A promise that resolves to an Ed25519 public key.
 * @throws {TypeError} If the integrity metadata is not signature-based.
 * @example
 * ```js
 * const publicKey = await importPublicKey("ed25519-JrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=");
 * const verified = await crypto.subtle.verify("Ed25519", publicKey, signature, data);
 * ```
 */
export async function importPublicKey(
  integrity: IntegrityMetadataLike | string,
): Promise<CryptoKey> {
  const { alg, val } = new IntegrityMetadata(integrity);

  if (!(alg in supportedSignatureAlgorithms)) {
    throw new TypeError("The integrity metadata must be signature-based.");
  }

  return crypto.subtle.importKey(
    "raw",
    decodeBase64(val),
    supportedSignatureAlgorithms[alg as SignatureAlgorithm],
    true,
    ["verify"],
  );
}

function encodeBase64(data: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(data)));
}

function decodeBase64(data: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
}

/**
 * Options for configuring an `IntegrityMetadataSet`.
 */
export type IntegrityMetadataSetOptions = {
  /** A custom function to determine the prioritized hash algorithm. */
  getPrioritizedHashAlgorithm?: GetPrioritizedHashAlgorithm;
};

/**
 * Class representing a set of integrity metadata, used for managing multiple hash algorithms,
 * signature algorithms, and their associated metadata.
 */
export class IntegrityMetadataSet {
  #set: ReadonlyArray<IntegrityMetadata>;
  #getPrioritizedHashAlgorithm = getPrioritizedHashAlgorithm;

  /**
   * Create an instance of `IntegrityMetadataSet` from integrity metadata or an array of integrity
   * metadata.
   * @param integrity The integrity metadata or an array of integrity metadata.
   * @param options Optional configuration options for hash algorithm prioritization.
   * @example
   * ```js
   * new IntegrityMetadataSet([
   *   "sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
   *   "sha384-VbxVaw0v4Pzlgrpf4Huq//A1ZTY4x6wNVJTCpkwL6hzFczHHwSpFzbyn9MNKCJ7r",
   *   "sha512-wVJ82JPBJHc9gRkRlwyP5uhX1t9dySJr2KFgYUwM2WOk3eorlLt9NgIe+dhl1c6ilKgt1JoLsmn1H256V/eUIQ==",
   * ])
   * ```
   *
   * or
   *
   * ```js
   * new IntegrityMetadataSet(`
   *   sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=
   *   sha384-VbxVaw0v4Pzlgrpf4Huq//A1ZTY4x6wNVJTCpkwL6hzFczHHwSpFzbyn9MNKCJ7r
   *   sha512-wVJ82JPBJHc9gRkRlwyP5uhX1t9dySJr2KFgYUwM2WOk3eorlLt9NgIe+dhl1c6ilKgt1JoLsmn1H256V/eUIQ==
   * `)
   * ```
   */
  constructor(
    integrity:
      | ReadonlyArray<IntegrityMetadataLike | string | null | undefined>
      | IntegrityMetadataLike
      | string
      | null
      | undefined,
    {
      getPrioritizedHashAlgorithm:
        _getPrioritizedHashAlgorithm = getPrioritizedHashAlgorithm,
    }: IntegrityMetadataSetOptions = {},
  ) {
    this.#set = [integrity]
      .flat()
      .flatMap(
        (
          integrity: IntegrityMetadataLike | string | null | undefined,
        ): ReadonlyArray<IntegrityMetadataLike | string | null | undefined> => {
          if (typeof integrity === "string") {
            return integrity.split(SeparatorRegex);
          }

          return [integrity];
        },
      )
      .map((integrity) => new IntegrityMetadata(integrity))
      .filter((integrityMetadata) => integrityMetadata.toString() !== "");

    this.#getPrioritizedHashAlgorithm = _getPrioritizedHashAlgorithm;
  }

  /**
   * Enables iteration over the set of integrity metadata.
   * @returns A generator that yields each IntegrityMetadata object.
   * @example
   * ```js
   * [...integrityMetadataSet]
   * ```
   */
  *[Symbol.iterator](): Generator<IntegrityMetadata> {
    for (const integrityMetadata of this.#set) {
      yield new IntegrityMetadata(integrityMetadata);
    }
  }

  /**
   * The number of integrity metadata entries in the set.
   */
  get size(): number {
    return this.#set.length;
  }

  /**
   * The subset of hash-based integrity metadata.
   * @see {@link https://wicg.github.io/signature-based-sri/#parsing}
   */
  get hashes(): IntegrityMetadataSet {
    return this.#filter(({ alg }) => alg in supportedHashAlgorithms);
  }

  /**
   * The subset of signature-based integrity metadata.
   *
   * If both `hashes` and `signatures` are non-empty, a resource is required to satisfy both.
   * @see {@link https://wicg.github.io/signature-based-sri/#matching}
   */
  get signatures(): IntegrityMetadataSet {
    return this.#filter(({ alg }) => alg in supportedSignatureAlgorithms);
  }

  #filter(
    predicate: (integrityMetadata: IntegrityMetadata) => boolean,
  ): IntegrityMetadataSet {
    return new IntegrityMetadataSet(this.#set.filter(predicate), {
      getPrioritizedHashAlgorithm: this.#getPrioritizedHashAlgorithm,
    });
  }

  /**
   * The strongest (most secure) integrity metadata from the set.
   *
   * Hashes and signatures are not comparable, so the strongest hashes are followed by all the
   * signatures, as Ed25519 is the only supported signature algorithm.
   * @see {@link https://www.w3.org/TR/SRI/#get-the-strongest-metadata-from-set}
   */
  get strongest(): IntegrityMetadataSet {
    let strongest = new IntegrityMetadataSet([]);

    for (const integrityMetadata of this.hashes) {
      const [{ alg } = new IntegrityMetadata("")] = strongest;

      const prioritizedHashAlgorithm = this.#getPrioritizedHashAlgorithm(
        alg as HashAlgorithm,
        integrityMetadata.alg as HashAlgorithm,
      );

      switch (prioritizedHashAlgorithm) {
        case "":
          strongest = new IntegrityMetadataSet([
            ...strongest,
            integrityMetadata,
          ]);
          break;
        case integrityMetadata.alg:
          strongest = new IntegrityMetadataSet(integrityMetadata);
          break;
        case alg:
          break;
      }
    }

    return new IntegrityMetadataSet([...strongest, ...this.signatures]);
  }

  /**
   * Returns an array of the strongest supported hash algorithms in the set.
   */
  get strongestHashAlgorithms(): ReadonlyArray<HashAlgorithm> {
    const strongestHashAlgorithms = [...this.strongest.hashes]
      .map(({ alg }) => alg as HashAlgorithm)
      .filter(Boolean);

    return [...new Set(strongestHashAlgorithms)];
  }

  /**
   * Checks if a given integrity metadata object or string matches any in the set.
   *
   * For signature algorithms, this only compares public keys. It does not verify any signature.
   * @param integrity The integrity metadata to match.
   * @returns `true` if the integrity metadata matches, `false` otherwise.
   * @example
   * ```js
   * integrityMetadataSet.match("sha256-MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=")
   * ```
   *
   * or
   *
   * ```js
   * integrityMetadataSet.match({
   *   alg: "sha256",
   *   val: "MV9b23bQeMQ7isAGTkoBZGErH853yGk0W/yUx1iU7dM=",
   * })
   * ```
   */
  match(integrity: IntegrityMetadataLike | string | null | undefined): boolean {
    return this.#set.some((integrityMetadata) =>
      integrityMetadata.match(integrity),
    );
  }

  /**
   * Joins the integrity metadata in the set into a single string, separated by the specified
   * separator.
   * @param separator The separator to use (default is a space).
   * @returns The joined string representation of the set.
   */
  join(separator = " "): string {
    return this.#set.map(String).join(separator);
  }

  /**
   * Converts the set of integrity metadata to a string representation.
   * @returns The string representation of the set.
   */
  toString(): string {
    return this.join();
  }

  /**
   * Converts the set of integrity metadata to a JSON string.
   * @returns The JSON string representation of the set.
   */
  toJSON(): string {
    return this.toString();
  }
}

/**
 * Asynchronously creates an `IntegrityMetadataSet` from a set of hash algorithms and data.
 * @param hashAlgorithms A single hash algorithm or an array of supported hash algorithms.
 * @param data The data to hash (in `ArrayBuffer` format).
 * @param options Optional configuration options for the metadata set.
 * @returns A promise that resolves to an `IntegrityMetadataSet` object.
 * @example
 * ```js
 * const res = new Response("Hello, world!");
 * const data = await res.arrayBuffer();
 * const set = await createIntegrityMetadataSet(["sha256", "sha384", "sha512"], data);
 * ```
 */
export async function createIntegrityMetadataSet(
  hashAlgorithms: ReadonlyArray<HashAlgorithm> | HashAlgorithm,
  data: ArrayBuffer,
  options: IntegrityMetadataSetOptions = {
    getPrioritizedHashAlgorithm,
  },
): Promise<IntegrityMetadataSet> {
  const set = await Promise.all(
    [hashAlgorithms].flat().map((alg) => createIntegrityMetadata(alg, data)),
  );

  return new IntegrityMetadataSet(set, options);
}
