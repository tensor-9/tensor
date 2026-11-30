/**
 * v1 (JAR) signature block fixtures. The two CMS blocks were produced by
 * `openssl cms -sign -binary -noattr [-keyid] -md sha256` over a one-line .SF
 * with an EC P-256 signer certificate issued by a separate root, and carry
 * [leaf, root] in that order. The DER builders below assemble the shapes a
 * producer may emit but OpenSSL does not (reordered or missing certificates,
 * several SignerInfos, BER indefinite lengths, malformed fields).
 */
import { Uint8ArrayReader, Uint8ArrayWriter, ZipWriter } from "@zip.js/zip.js";
import { apkSchemeValue } from "./signingScheme.js";

const fromBase64 = (text: string): Uint8Array =>
  Uint8Array.from(Buffer.from(text, "base64"));

/** CN=Tensor Test Signer,O=Tensor,C=PT; serial 0x1234; issued by the root below. */
export const LEAF_CERTIFICATE = fromBase64(
  "MIIBmzCCAUGgAwIBAgICEjQwCgYIKoZIzj0EAwIwLDEZMBcGA1UEAwwQVGVuc29yIFRlc3QgUm9vdDEPMA0GA1UECgwGVGVuc29yMCAXDTI2MTEzMDEzMTgxMloYDzIxMjYxMTA2MTMxODEyWjA7MRswGQYDVQQDDBJUZW5zb3IgVGVzdCBTaWduZXIxDzANBgNVBAoMBlRlbnNvcjELMAkGA1UEBhMCUFQwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNCAARmQkvMg3P6Bh10jX64opp95CK+sloKsTIv+DnMDx04LBJxJb0nYhfQ9eqBXZle+fCvFAcWPvmy9KMAYEUKLluqo0IwQDAdBgNVHQ4EFgQUAXcTSQ1pV+KOPLSmk4npu1dSqdswHwYDVR0jBBgwFoAUjCdEZq/uf83AkVU6SeG7T4YwPDAwCgYIKoZIzj0EAwIDSAAwRQIgFkNMELX2rnn4TRomMsyloixvMFfEtk/LNuGOWUeHOuICIQCZycuBn7k1u3/dOy361YdHYLPeyKlEzRgxyvhBWYut6g==",
);
export const LEAF_SHA256 =
  "be5c644d6afea25bf1b0b769bb661ea05c1c75a1151b868cfe522ac4cf7e5b33";
export const LEAF_SUBJECT = "CN=Tensor Test Signer\nO=Tensor\nC=PT";

/** CN=Tensor Test Root,O=Tensor; self-signed, serial 1. */
export const ROOT_CERTIFICATE = fromBase64(
  "MIIBnDCCAUKgAwIBAgIBATAKBggqhkjOPQQDAjAsMRkwFwYDVQQDDBBUZW5zb3IgVGVzdCBSb290MQ8wDQYDVQQKDAZUZW5zb3IwIBcNMjYxMTMwMTMxODEyWhgPMjEyNjExMDYxMzE4MTJaMCwxGTAXBgNVBAMMEFRlbnNvciBUZXN0IFJvb3QxDzANBgNVBAoMBlRlbnNvcjBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABHCc6YPwzoZu9PJGqNEUK+dq1jGuTWNVBXypZ1/BWpyovGHPaCojmGGL5I28JyQ7qyS6ob0L0WVxopim5J76/jCjUzBRMB0GA1UdDgQWBBSMJ0Rmr+5/zcCRVTpJ4btPhjA8MDAfBgNVHSMEGDAWgBSMJ0Rmr+5/zcCRVTpJ4btPhjA8MDAPBgNVHRMBAf8EBTADAQH/MAoGCCqGSM49BAMCA0gAMEUCIQDGmTIGR2euBs5EmPlqYHp2sA8l60FZepXOBMtPcLn6HgIgeFxOhie0j6+t3GvuQjm5UNa+6ej+dosNDkNvPA8SWJE=",
);
export const ROOT_SHA256 =
  "5bf322e711087bf011c0ffd382361122652ef7dda1c911025164a4c0c90f194f";

/** OpenSSL CMS, SignerInfo identified by issuerAndSerialNumber. */
export const OPENSSL_BLOCK_ISSUER_SERIAL = fromBase64(
  "MIIEFQYJKoZIhvcNAQcCoIIEBjCCBAICAQExDTALBglghkgBZQMEAgEwCwYJKoZIhvcNAQcBoIIDPzCCAZswggFBoAMCAQICAhI0MAoGCCqGSM49BAMCMCwxGTAXBgNVBAMMEFRlbnNvciBUZXN0IFJvb3QxDzANBgNVBAoMBlRlbnNvcjAgFw0yNjExMzAxMzE4MTJaGA8yMTI2MTEwNjEzMTgxMlowOzEbMBkGA1UEAwwSVGVuc29yIFRlc3QgU2lnbmVyMQ8wDQYDVQQKDAZUZW5zb3IxCzAJBgNVBAYTAlBUMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEZkJLzINz+gYddI1+uKKafeQivrJaCrEyL/g5zA8dOCwScSW9J2IX0PXqgV2ZXvnwrxQHFj75svSjAGBFCi5bqqNCMEAwHQYDVR0OBBYEFAF3E0kNaVfijjy0ppOJ6btXUqnbMB8GA1UdIwQYMBaAFIwnRGav7n/NwJFVOknhu0+GMDwwMAoGCCqGSM49BAMCA0gAMEUCIBZDTBC19q55+E0aJjLMpaIsbzBXxLZPyzbhjllHhzriAiEAmcnLgZ+5Nbt/3Tst+tWHR2Cz3sipRM0YMcr4QVmLreowggGcMIIBQqADAgECAgEBMAoGCCqGSM49BAMCMCwxGTAXBgNVBAMMEFRlbnNvciBUZXN0IFJvb3QxDzANBgNVBAoMBlRlbnNvcjAgFw0yNjExMzAxMzE4MTJaGA8yMTI2MTEwNjEzMTgxMlowLDEZMBcGA1UEAwwQVGVuc29yIFRlc3QgUm9vdDEPMA0GA1UECgwGVGVuc29yMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEcJzpg/DOhm708kao0RQr52rWMa5NY1UFfKlnX8FanKi8Yc9oKiOYYYvkjbwnJDurJLqhvQvRZXGimKbknvr+MKNTMFEwHQYDVR0OBBYEFIwnRGav7n/NwJFVOknhu0+GMDwwMB8GA1UdIwQYMBaAFIwnRGav7n/NwJFVOknhu0+GMDwwMA8GA1UdEwEB/wQFMAMBAf8wCgYIKoZIzj0EAwIDSAAwRQIhAMaZMgZHZ64GzkSY+WpgenawDyXrQVl6lc4Ey09wufoeAiB4XE6GJ7SPr63ca+5COblQ1r7p6P52iw0OQ288DxJYkTGBnTCBmgIBATAyMCwxGTAXBgNVBAMMEFRlbnNvciBUZXN0IFJvb3QxDzANBgNVBAoMBlRlbnNvcgICEjQwCwYJYIZIAWUDBAIBMAoGCCqGSM49BAMCBEgwRgIhAPESVAVpXkrmRw3JZDq+qMvCWI/rKfw4edys9VLzvvQQAiEAoySVhFjSuoSjJ/lxoi+qoFZUmsAhh25CCLu4+ZfIbXc=",
);

/** OpenSSL CMS (`-keyid`), SignerInfo identified by subjectKeyIdentifier. */
export const OPENSSL_BLOCK_KEY_ID = fromBase64(
  "MIID8wYJKoZIhvcNAQcCoIID5DCCA+ACAQMxDTALBglghkgBZQMEAgEwCwYJKoZIhvcNAQcBoIIDPzCCAZswggFBoAMCAQICAhI0MAoGCCqGSM49BAMCMCwxGTAXBgNVBAMMEFRlbnNvciBUZXN0IFJvb3QxDzANBgNVBAoMBlRlbnNvcjAgFw0yNjExMzAxMzE4MTJaGA8yMTI2MTEwNjEzMTgxMlowOzEbMBkGA1UEAwwSVGVuc29yIFRlc3QgU2lnbmVyMQ8wDQYDVQQKDAZUZW5zb3IxCzAJBgNVBAYTAlBUMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEZkJLzINz+gYddI1+uKKafeQivrJaCrEyL/g5zA8dOCwScSW9J2IX0PXqgV2ZXvnwrxQHFj75svSjAGBFCi5bqqNCMEAwHQYDVR0OBBYEFAF3E0kNaVfijjy0ppOJ6btXUqnbMB8GA1UdIwQYMBaAFIwnRGav7n/NwJFVOknhu0+GMDwwMAoGCCqGSM49BAMCA0gAMEUCIBZDTBC19q55+E0aJjLMpaIsbzBXxLZPyzbhjllHhzriAiEAmcnLgZ+5Nbt/3Tst+tWHR2Cz3sipRM0YMcr4QVmLreowggGcMIIBQqADAgECAgEBMAoGCCqGSM49BAMCMCwxGTAXBgNVBAMMEFRlbnNvciBUZXN0IFJvb3QxDzANBgNVBAoMBlRlbnNvcjAgFw0yNjExMzAxMzE4MTJaGA8yMTI2MTEwNjEzMTgxMlowLDEZMBcGA1UEAwwQVGVuc29yIFRlc3QgUm9vdDEPMA0GA1UECgwGVGVuc29yMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEcJzpg/DOhm708kao0RQr52rWMa5NY1UFfKlnX8FanKi8Yc9oKiOYYYvkjbwnJDurJLqhvQvRZXGimKbknvr+MKNTMFEwHQYDVR0OBBYEFIwnRGav7n/NwJFVOknhu0+GMDwwMB8GA1UdIwQYMBaAFIwnRGav7n/NwJFVOknhu0+GMDwwMA8GA1UdEwEB/wQFMAMBAf8wCgYIKoZIzj0EAwIDSAAwRQIhAMaZMgZHZ64GzkSY+WpgenawDyXrQVl6lc4Ey09wufoeAiB4XE6GJ7SPr63ca+5COblQ1r7p6P52iw0OQ288DxJYkTF8MHoCAQOAFAF3E0kNaVfijjy0ppOJ6btXUqnbMAsGCWCGSAFlAwQCATAKBggqhkjOPQQDAgRGMEQCIAxaGj4QQJfY48ARaov48nbNFljEIDhZYYYkc2lp7KxRAiBUQ/yRHISH5LS0Fqze0ZNkwIankyXBmAnmoYZoZVtcWA==",
);

export const OID_SHA256 = "2.16.840.1.101.3.4.2.1";
export const OID_ECDSA_SHA256 = "1.2.840.10045.4.3.2";

/** DER length octets (definite form). */
const lengthOctets = (length: number): number[] => {
  if (length < 0x80) return [length];
  const out: number[] = [];
  for (let v = length; v > 0; v = Math.floor(v / 256)) out.unshift(v & 0xff);
  return [0x80 | out.length, ...out];
};

export const tlv = (
  tag: number,
  ...content: readonly Uint8Array[]
): Uint8Array => {
  const body = Buffer.concat(content);
  return Uint8Array.from([tag, ...lengthOctets(body.length), ...body]);
};
/** A constructed element in BER indefinite-length form. */
export const indefinite = (
  tag: number,
  ...content: readonly Uint8Array[]
): Uint8Array =>
  Uint8Array.from(
    Buffer.concat([Buffer.from([tag, 0x80]), ...content, Buffer.from([0, 0])]),
  );

const encodeOid = (dotted: string): Uint8Array => {
  const [a = 0, b = 0, ...rest] = dotted.split(".").map(Number);
  const out = [a * 40 + b];
  for (const arc of rest) {
    const bytes = [arc & 0x7f];
    for (let v = Math.floor(arc / 128); v > 0; v = Math.floor(v / 128))
      bytes.unshift(0x80 | (v & 0x7f));
    out.push(...bytes);
  }
  return tlv(0x06, Uint8Array.from(out));
};
export const oid = encodeOid;
const integer = (value: number): Uint8Array =>
  tlv(0x02, Uint8Array.from([value]));
const algorithm = (dotted: string): Uint8Array => tlv(0x30, oid(dotted));

interface DerSpan {
  readonly start: number;
  readonly content: number;
  readonly end: number;
}

/** Definite-length children of `bytes[start, end)`; fixture certificates only. */
const derChildren = (
  bytes: Uint8Array,
  start: number,
  end: number,
): DerSpan[] => {
  const out: DerSpan[] = [];
  for (let at = start; at < end;) {
    const first = bytes[at + 1] ?? 0;
    const count = first > 0x80 ? first & 0x7f : 0;
    let length = first > 0x80 ? 0 : first;
    for (let i = 0; i < count; i += 1)
      length = length * 256 + (bytes[at + 2 + i] ?? 0);
    const content = at + 2 + count;
    out.push({ start: at, content, end: content + length });
    at = content + length;
  }
  return out;
};

/** The v3 tbsCertificate fields of a fixture certificate, and its outer parts. */
const certificateParts = (certificate: Uint8Array) => {
  const [cert] = derChildren(certificate, 0, certificate.length);
  const [tbs, ...outer] = derChildren(certificate, cert!.content, cert!.end);
  return {
    fields: derChildren(certificate, tbs!.content, tbs!.end),
    outer,
  };
};

/** tbsCertificate fields a SignerInfo names: issuer Name TLV and serial content. */
const issuerAndSerial = (
  certificate: Uint8Array,
  serial?: Uint8Array,
): Uint8Array => {
  // Fixture certificates are v3 with short-form serials: walk the known layout.
  const { fields } = certificateParts(certificate);
  const serialField = fields[1]!;
  const issuer = fields[3]!;
  return tlv(
    0x30,
    certificate.subarray(issuer.start, issuer.end),
    serial ?? certificate.subarray(serialField.start, serialField.end),
  );
};

/** A Name of `count` OU attributes, each a UTF8String of `value`. */
export const organizationalUnits = (count: number, value: string): Uint8Array =>
  tlv(
    0x30,
    ...Array.from({ length: count }, () =>
      tlv(
        0x31,
        tlv(0x30, oid("2.5.4.11"), tlv(0x0c, new TextEncoder().encode(value))),
      ),
    ),
  );

/**
 * `certificate` with its subject replaced. The signature no longer matches,
 * which nothing here verifies; issuer and serial are kept so a SignerInfo
 * still names it.
 */
export const withSubject = (
  certificate: Uint8Array,
  subject: Uint8Array,
): Uint8Array => {
  const { fields, outer } = certificateParts(certificate);
  const part = ({ start, end }: DerSpan) => certificate.subarray(start, end);
  return tlv(
    0x30,
    tlv(
      0x30,
      ...fields.map((field, index) => (index === 5 ? subject : part(field))),
    ),
    ...outer.map(part),
  );
};

/** Replace a fixture serial INTEGER (the full TLV) without asserting a valid signature. */
export const withSerial = (
  certificate: Uint8Array,
  serial: Uint8Array,
): Uint8Array => {
  const { fields, outer } = certificateParts(certificate);
  const part = ({ start, end }: DerSpan) => certificate.subarray(start, end);
  return tlv(
    0x30,
    tlv(
      0x30,
      ...fields.map((field, index) => (index === 1 ? serial : part(field))),
    ),
    ...outer.map(part),
  );
};

/** Replace a fixture's issuer or extensions without asserting a valid signature. */
export const withIssuer = (
  certificate: Uint8Array,
  issuer: Uint8Array,
): Uint8Array => {
  const { fields, outer } = certificateParts(certificate);
  const part = ({ start, end }: DerSpan) => certificate.subarray(start, end);
  return tlv(
    0x30,
    tlv(
      0x30,
      ...fields.map((field, index) => (index === 3 ? issuer : part(field))),
    ),
    ...outer.map(part),
  );
};
export const withExtension = (
  certificate: Uint8Array,
  bytes: Uint8Array,
): Uint8Array => {
  const { fields, outer } = certificateParts(certificate);
  const part = ({ start, end }: DerSpan) => certificate.subarray(start, end);
  const extension = tlv(
    0xa3,
    tlv(0x30, tlv(0x30, oid("1.2.3.4"), tlv(0x04, bytes))),
  );
  return tlv(
    0x30,
    tlv(
      0x30,
      ...fields.map((field) =>
        certificate[field.start] === 0xa3 ? extension : part(field),
      ),
    ),
    ...outer.map(part),
  );
};

/** The certificate with its `extensions [3]` field declared twice. */
export const withRepeatedExtensions = (certificate: Uint8Array): Uint8Array => {
  const { fields, outer } = certificateParts(certificate);
  const part = ({ start, end }: DerSpan) => certificate.subarray(start, end);
  return tlv(
    0x30,
    tlv(
      0x30,
      ...fields.flatMap((field) =>
        certificate[field.start] === 0xa3
          ? [part(field), part(field)]
          : [part(field)],
      ),
    ),
    ...outer.map(part),
  );
};

/**
 * The certificate with its one `extensions [3]` field replaced by a
 * subjectKeyIdentifier extension for each key identifier, in order.
 */
export const withSubjectKeyIdentifiers = (
  certificate: Uint8Array,
  ...keyIdentifiers: readonly Uint8Array[]
): Uint8Array => {
  const { fields, outer } = certificateParts(certificate);
  const part = ({ start, end }: DerSpan) => certificate.subarray(start, end);
  const extensions = tlv(
    0xa3,
    tlv(
      0x30,
      ...keyIdentifiers.map((keyIdentifier) =>
        tlv(0x30, oid("2.5.29.14"), tlv(0x04, tlv(0x04, keyIdentifier))),
      ),
    ),
  );
  return tlv(
    0x30,
    tlv(
      0x30,
      ...fields.map((field) =>
        certificate[field.start] === 0xa3 ? extensions : part(field),
      ),
    ),
    ...outer.map(part),
  );
};

export interface SignerInfoSpec {
  /** Certificate whose issuer and serial the SignerInfo names. */
  readonly names: Uint8Array;
  /** Replace the required signature TLV, including omission for malformed fixtures. */
  readonly signature?: Uint8Array;
  /**
   * INTEGER content of issuerAndSerialNumber.serialNumber when it must differ
   * from the certificate named by `names`.
   */
  readonly serial?: Uint8Array;
  /** Complete digest algorithm OID TLV, including bounded-parser fixtures. */
  readonly digestAlgorithmOid?: Uint8Array;
}

export const signerInfo = ({
  names,
  signature,
  serial,
  digestAlgorithmOid,
}: SignerInfoSpec): Uint8Array =>
  tlv(
    0x30,
    integer(1),
    issuerAndSerial(
      names,
      serial === undefined ? undefined : tlv(0x02, serial),
    ),
    tlv(0x30, digestAlgorithmOid ?? oid(OID_SHA256)),
    algorithm(OID_ECDSA_SHA256),
    signature ?? tlv(0x04, Uint8Array.from([1, 2, 3])),
  );

/** ContentInfo { signedData, [0] SignedData { … certificates, signerInfos } }. */
export const signedDataBlock = (options: {
  readonly certificates: readonly Uint8Array[];
  readonly signerInfos: readonly Uint8Array[];
  readonly contentType?: string;
  readonly encapsulatedContent?: Uint8Array;
  readonly digestAlgorithmOid?: Uint8Array;
}): Uint8Array =>
  tlv(
    0x30,
    oid(options.contentType ?? "1.2.840.113549.1.7.2"),
    tlv(
      0xa0,
      tlv(
        0x30,
        integer(1),
        tlv(0x31, tlv(0x30, options.digestAlgorithmOid ?? oid(OID_SHA256))),
        tlv(
          0x30,
          oid("1.2.840.113549.1.7.1"),
          ...(options.encapsulatedContent === undefined
            ? []
            : [tlv(0xa0, options.encapsulatedContent)]),
        ),
        tlv(0xa0, ...options.certificates),
        tlv(0x31, ...options.signerInfos),
      ),
    ),
  );

/**
 * A v1-signed archive: each entry stored or deflated as requested. Local
 * headers defer their sizes to a data descriptor unless `dataDescriptor` is
 * false, as apksigner writes them.
 */
export const zipWith = async (
  entries: readonly {
    readonly name: string;
    readonly data: Uint8Array | string;
    readonly stored?: boolean;
  }[],
  options: { readonly dataDescriptor?: boolean } = {},
): Promise<Uint8Array> => {
  const writer = new ZipWriter(new Uint8ArrayWriter(), {
    dataDescriptor: options.dataDescriptor ?? true,
  });
  for (const entry of entries)
    await writer.add(
      entry.name,
      new Uint8ArrayReader(
        typeof entry.data === "string"
          ? new TextEncoder().encode(entry.data)
          : entry.data,
      ),
      { level: entry.stored === true ? 0 : 6 },
    );
  return writer.close();
};

const u32 = (v: number): number[] => [
  v & 0xff,
  (v >> 8) & 0xff,
  (v >> 16) & 0xff,
  (v >>> 24) & 0xff,
];
const u64 = (v: number): number[] => [...u32(v), ...u32(0)];
const lp = (b: Uint8Array): Buffer =>
  Buffer.concat([Buffer.from(u32(b.length)), b]);

/** An APK Signature Scheme v2 value with one signer carrying `certificate`. */
export const v2SchemeValue = (certificate: Uint8Array): Uint8Array => {
  const digest = lp(
    Buffer.concat([Buffer.from(u32(0x0103)), lp(new Uint8Array(32))]),
  );
  const signedData = Buffer.concat([
    lp(digest),
    lp(lp(certificate)),
    lp(new Uint8Array(0)),
  ]);
  return apkSchemeValue(signedData);
};

/** Insert an APK Signing Block before the central directory of a comment-free ZIP. */
export const withSigningBlock = (
  zip: Uint8Array,
  pairs: readonly { readonly id: number; readonly value: Uint8Array }[],
): Uint8Array => {
  const bytes = Buffer.from(zip);
  const eocd = bytes.length - 22;
  if (bytes.readUInt32LE(eocd) !== 0x06054b50)
    throw new Error("fixture ZIP must end with a comment-free EOCD");
  const cdOffset = bytes.readUInt32LE(eocd + 16);
  const framed = Buffer.concat(
    pairs.flatMap((p) => [
      Buffer.from([...u64(4 + p.value.length), ...u32(p.id)]),
      Buffer.from(p.value),
    ]),
  );
  const size = framed.length + 8 + 16;
  const block = Buffer.concat([
    Buffer.from(u64(size)),
    framed,
    Buffer.from(u64(size)),
    Buffer.from("APK Sig Block 42", "latin1"),
  ]);
  const tail = Buffer.from(bytes.subarray(cdOffset));
  tail.writeUInt32LE(cdOffset + block.length, tail.length - 22 + 16);
  return Uint8Array.from(
    Buffer.concat([bytes.subarray(0, cdOffset), block, tail]),
  );
};

export const APK_SIGNATURE_V2_ID = 0x7109871a;

export const APK_SIGNATURE_V3_ID = 0xf05368c0;
const PROOF_OF_ROTATION_ATTR_ID = 0x3ba06f8c;

/**
 * An APK Signature Scheme v3 value with one signer carrying `certificate` and,
 * when given, a proof-of-rotation lineage over `lineage` (oldest first, every
 * capability retained). Null declares an empty certificate sequence rather
 * than a certificate containing zero bytes. Node signatures are empty:
 * nothing here is verified.
 */
export const v3SchemeValue = (
  certificate: Uint8Array | null,
  lineage?: readonly Uint8Array[],
): Uint8Array => {
  const digest = lp(
    Buffer.concat([Buffer.from(u32(0x0103)), lp(new Uint8Array(32))]),
  );
  const node = (cert: Uint8Array): Buffer =>
    lp(
      Buffer.concat([
        lp(Buffer.concat([lp(cert), Buffer.from(u32(0))])),
        Buffer.from(u32(0x17)),
        Buffer.from(u32(0)),
        lp(new Uint8Array(0)),
      ]),
    );
  const attributes =
    lineage === undefined
      ? []
      : [
          lp(
            Buffer.concat([
              Buffer.from(u32(PROOF_OF_ROTATION_ATTR_ID)),
              Buffer.from(u32(1)),
              ...lineage.map(node),
            ]),
          ),
        ];
  const signedData = Buffer.concat([
    lp(digest),
    lp(certificate === null ? new Uint8Array() : lp(certificate)),
    Buffer.from(u32(28)),
    Buffer.from(u32(0x7fffffff)),
    lp(Buffer.concat(attributes)),
  ]);
  return apkSchemeValue(signedData, { min: 28, max: 0x7fffffff });
};

/** The central-directory record and local header offsets of the entry `name`. */
export const zipEntryOffsets = (
  zip: Uint8Array,
  name: string,
): { readonly central: number; readonly local: number } => {
  const bytes = Buffer.from(zip.buffer, zip.byteOffset, zip.byteLength);
  const encoded = Buffer.from(name);
  for (
    let at = bytes.readUInt32LE(bytes.length - 22 + 16);
    bytes.readUInt32LE(at) === 0x02014b50;
    at +=
      46 +
      bytes.readUInt16LE(at + 28) +
      bytes.readUInt16LE(at + 30) +
      bytes.readUInt16LE(at + 32)
  )
    if (
      bytes.readUInt16LE(at + 28) === encoded.length &&
      bytes.subarray(at + 46, at + 46 + encoded.length).equals(encoded)
    )
      return { central: at, local: bytes.readUInt32LE(at + 42) };
  throw new Error(`fixture ZIP has no entry ${name}`);
};
