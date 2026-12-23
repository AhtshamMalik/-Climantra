import bcrypt from 'bcryptjs';

export function hashPassword(plain, rounds = 12) {
  return bcrypt.hash(plain, rounds);
}

export function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}
