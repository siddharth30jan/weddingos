import "server-only";
import bcrypt from "bcryptjs";

const COST = 12; // ERD 4.1

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, COST);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Compared against when no user matches the email, so a wrong email takes as long
 * as a wrong password and response time does not reveal which accounts exist.
 * Started when the module loads, so no request pays for creating it.
 */
const dummyHash = bcrypt.hash("weddingos-timing-equaliser", COST);

export async function burnPasswordCheck(password: string): Promise<void> {
  await bcrypt.compare(password, await dummyHash);
}
