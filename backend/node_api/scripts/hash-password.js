import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';

const password = process.argv[2];

if (!password) {
  console.error('Usage: npm run hash-password -- "your-password"');
  console.error('The password must be at least 8 characters long.');
  process.exit(1);
}

if (password.length < 8 || password.length > 72) {
  console.error('The password must be between 8 and 72 characters long.');
  process.exit(1);
}

const hash = await bcrypt.hash(password, env.bcryptSaltRounds);
console.log(hash);
