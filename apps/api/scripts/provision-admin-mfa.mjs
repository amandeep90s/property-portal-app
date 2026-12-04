import { generateSecret, generateURI } from "otplib";
import { encryptAdminMfaSecret } from "../dist/auth/admin-mfa-crypto.js";

const userId = process.argv[2]?.toLowerCase();
const key = process.env.ADMIN_MFA_ENCRYPTION_KEY;
if (
  !userId ||
  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) ||
  !key
) {
  throw new Error("Provide the admin user UUID and ADMIN_MFA_ENCRYPTION_KEY");
}

const secret = generateSecret();
const ciphertext = encryptAdminMfaSecret(userId, secret, key);
console.log("Sensitive authenticator URI (do not log or share):");
console.log(generateURI({ issuer: "Property Portal", label: userId, secret }));
console.log("Encrypted credential for admin_mfa_credentials.secret_ciphertext:");
console.log(ciphertext);
