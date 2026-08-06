import { customAlphabet } from "nanoid";

const READABLE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const nanoid = customAlphabet(READABLE_ALPHABET, 10);

/** Gera uma senha temporária legível (sem caracteres ambíguos tipo 0/O, 1/l). */
export function generateTempPassword(): string {
  return `${nanoid()}!`;
}
