import { z } from "zod";

export const USERNAME_PATTERN = /^[a-z0-9._]{3,20}$/;

/** Normaliza o nome de usuário: sem espaços nas pontas, sem "@" inicial, minúsculo. */
export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@/, "").toLowerCase();
}

/** Retorna a mensagem de erro, ou null quando o nome é válido. */
export function validateUsername(raw: string): string | null {
  const value = normalizeUsername(raw);
  if (value.length < 3) return "O nome de usuário precisa ter pelo menos 3 caracteres.";
  if (value.length > 20) return "O nome de usuário pode ter no máximo 20 caracteres.";
  if (!USERNAME_PATTERN.test(value))
    return "Use apenas letras minúsculas, números, ponto (.) e sublinhado (_).";
  return null;
}

export const emailSchema = z
  .string()
  .trim()
  .min(1, { message: "Informe seu e-mail." })
  .max(255, { message: "E-mail muito longo." })
  .email({ message: "Digite um e-mail válido, como nome@exemplo.com." });

export function validateEmail(raw: string): string | null {
  const result = emailSchema.safeParse(raw);
  return result.success ? null : (result.error.issues[0]?.message ?? "E-mail inválido.");
}

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH)
    return `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  if (password.length > PASSWORD_MAX_LENGTH)
    return `A senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    return "A senha precisa ter pelo menos uma letra e um número.";
  return null;
}

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function validateAvatarFile(file: { type: string; size: number }): string | null {
  if (!(AVATAR_ALLOWED_TYPES as readonly string[]).includes(file.type))
    return "Formato não suportado. Envie uma imagem JPG, PNG ou WEBP.";
  if (file.size > AVATAR_MAX_BYTES) return "A imagem pode ter no máximo 2 MB.";
  return null;
}

export const BIO_MAX_LENGTH = 300;
