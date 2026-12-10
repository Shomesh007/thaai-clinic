// Usage: npm run admin:hash -- 'the-password'
// Prints a value for `npx wrangler secret put ADMIN_PASSWORD_HASH`.
const password = process.argv[2];
if (!password) {
  console.error("Usage: npm run admin:hash -- 'password'");
  process.exit(1);
}
const ITERATIONS = 100_000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256);
const b64 = (u) => Buffer.from(u).toString('base64');
console.log(`pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(new Uint8Array(bits))}`);
