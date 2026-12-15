const PRIV_KEY_PREFIX = "lumio_e2ee_priv_";
const PUB_KEY_PREFIX = "lumio_e2ee_pub_";
export const UNDECRYPTABLE_FALLBACK = "[Encrypted on another device]";

const sharedKeyCache = new Map();

function getSubtleCrypto() {
  if (typeof window === "undefined") return null;
  return window.crypto?.subtle || null;
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(String(base64));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function parseJwk(input) {
  if (!input) return null;
  if (typeof input === "string") {
    try {
      return JSON.parse(input);
    } catch {
      return null;
    }
  }
  return typeof input === "object" ? input : null;
}

function isValidPublicEcJwk(jwk) {
  return Boolean(
    jwk &&
      jwk.kty === "EC" &&
      jwk.crv === "P-256" &&
      typeof jwk.x === "string" &&
      typeof jwk.y === "string"
  );
}

function isValidPrivateEcJwk(jwk) {
  return Boolean(isValidPublicEcJwk(jwk) && typeof jwk.d === "string");
}

export function getLocalPrivateKeyJwk(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(`${PRIV_KEY_PREFIX}${userId}`);
    const parsed = parseJwk(raw);
    return isValidPrivateEcJwk(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getLocalPublicKeyString(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(`${PUB_KEY_PREFIX}${userId}`);
    const parsed = parseJwk(raw);
    if (!isValidPublicEcJwk(parsed)) return null;
    return JSON.stringify({
      kty: parsed.kty,
      crv: parsed.crv,
      x: parsed.x,
      y: parsed.y,
      ext: true,
    });
  } catch {
    return null;
  }
}

export function hasLocalE2EEKeys(userId) {
  return Boolean(getLocalPrivateKeyJwk(userId) && getLocalPublicKeyString(userId) && getSubtleCrypto());
}

export async function initUserKeys(userId) {
  if (!userId) return null;
  const subtle = getSubtleCrypto();
  if (!subtle) return null;

  const existingPriv = getLocalPrivateKeyJwk(userId);
  const existingPubRaw = (() => {
    try {
      return parseJwk(localStorage.getItem(`${PUB_KEY_PREFIX}${userId}`));
    } catch {
      return null;
    }
  })();

  if (existingPriv && isValidPublicEcJwk(existingPubRaw) && existingPriv.x === existingPubRaw.x) {
    const canonicalPub = {
      kty: existingPubRaw.kty,
      crv: existingPubRaw.crv,
      x: existingPubRaw.x,
      y: existingPubRaw.y,
      ext: true,
    };
    return {
      privateKeyJwk: existingPriv,
      publicKeyJwk: canonicalPub,
      publicKeyString: JSON.stringify(canonicalPub),
    };
  }

  const keyPair = await subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey", "deriveBits"]
  );

  const privateKeyJwk = await subtle.exportKey("jwk", keyPair.privateKey);
  const exportedPubJwk = await subtle.exportKey("jwk", keyPair.publicKey);
  const publicKeyJwk = {
    kty: exportedPubJwk.kty,
    crv: exportedPubJwk.crv,
    x: exportedPubJwk.x,
    y: exportedPubJwk.y,
    ext: true,
  };
  const publicKeyString = JSON.stringify(publicKeyJwk);

  try {
    localStorage.setItem(`${PRIV_KEY_PREFIX}${userId}`, JSON.stringify(privateKeyJwk));
    localStorage.setItem(`${PUB_KEY_PREFIX}${userId}`, publicKeyString);
  } catch {
    // Ignore storage unavailability
  }

  sharedKeyCache.clear();

  return {
    privateKeyJwk,
    publicKeyJwk,
    publicKeyString,
  };
}

export async function deriveSharedKey(myPrivateKeyJwk, theirPublicKeyJwk) {
  const subtle = getSubtleCrypto();
  if (!subtle) return null;

  const priv = parseJwk(myPrivateKeyJwk);
  const pub = parseJwk(theirPublicKeyJwk);
  if (!isValidPrivateEcJwk(priv) || !isValidPublicEcJwk(pub)) {
    return null;
  }

  const cacheKey = `${priv.x}:${pub.x}`;
  if (sharedKeyCache.has(cacheKey)) {
    return sharedKeyCache.get(cacheKey);
  }

  const sanitizedPriv = {
    kty: priv.kty,
    crv: priv.crv,
    x: priv.x,
    y: priv.y,
    d: priv.d,
    ext: true,
  };

  const sanitizedPub = {
    kty: pub.kty,
    crv: pub.crv,
    x: pub.x,
    y: pub.y,
    ext: true,
  };

  const [privateCryptoKey, publicCryptoKey] = await Promise.all([
    subtle.importKey(
      "jwk",
      sanitizedPriv,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveKey"]
    ),
    subtle.importKey(
      "jwk",
      sanitizedPub,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      []
    ),
  ]);

  const aesKey = await subtle.deriveKey(
    { name: "ECDH", public: publicCryptoKey },
    privateCryptoKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );

  sharedKeyCache.set(cacheKey, aesKey);
  return aesKey;
}

export async function encryptMessage(plaintext, sharedKey) {
  const subtle = getSubtleCrypto();
  if (!subtle || !sharedKey) {
    throw new Error("Encryption key is unavailable");
  }

  const ivBytes = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(String(plaintext));

  const cipherBuffer = await subtle.encrypt(
    { name: "AES-GCM", iv: ivBytes },
    sharedKey,
    encoded
  );

  return {
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    iv: bytesToBase64(ivBytes),
    isEncrypted: true,
  };
}

export async function decryptMessage(ciphertextBase64, ivBase64, sharedKey) {
  const subtle = getSubtleCrypto();
  if (!subtle || !sharedKey || !ciphertextBase64 || !ivBase64) {
    return UNDECRYPTABLE_FALLBACK;
  }

  try {
    const cipherBytes = base64ToBytes(ciphertextBase64);
    const ivBytes = base64ToBytes(ivBase64);

    const plainBuffer = await subtle.decrypt(
      { name: "AES-GCM", iv: ivBytes },
      sharedKey,
      cipherBytes
    );

    return new TextDecoder().decode(plainBuffer);
  } catch {
    return UNDECRYPTABLE_FALLBACK;
  }
}

export async function decryptMessageRecord(msg, sharedKey) {
  if (!msg) return msg;

  let nextMsg = msg;

  if (msg.isEncrypted && msg.iv && msg.content) {
    const plain = await decryptMessage(msg.content, msg.iv, sharedKey);
    nextMsg = { ...nextMsg, content: plain };
  }

  if (msg.replyTo?.isEncrypted && msg.replyTo?.iv && msg.replyTo?.content) {
    const replyPlain = await decryptMessage(
      msg.replyTo.content,
      msg.replyTo.iv,
      sharedKey
    );
    nextMsg = {
      ...nextMsg,
      replyTo: { ...msg.replyTo, content: replyPlain },
    };
  }

  return nextMsg;
}
