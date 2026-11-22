import { describe, expect, it } from "vitest";

import { validateAvatarFile, validateEmail, validatePassword, validateUsername } from "./validation";

describe("nome de usuário", () => {
  it("aceita 3 a 20 caracteres com letras minúsculas, números, ponto e sublinhado", () => {
    expect(validateUsername("ana")).toBeNull();
    expect(validateUsername("joao.silva_99")).toBeNull();
    expect(validateUsername("a".repeat(20))).toBeNull();
  });

  it("recusa nomes curtos, longos ou com caracteres especiais", () => {
    expect(validateUsername("ab")).not.toBeNull();
    expect(validateUsername("a".repeat(21))).not.toBeNull();
    expect(validateUsername("joão")).not.toBeNull();
    expect(validateUsername("ana-maria")).not.toBeNull();
  });
});

describe("senha", () => {
  it("exige pelo menos 8 caracteres com letra e número", () => {
    expect(validatePassword("abc12345")).toBeNull();
    expect(validatePassword("abc1234")).not.toBeNull();
    expect(validatePassword("abcdefgh")).not.toBeNull();
    expect(validatePassword("12345678")).not.toBeNull();
  });
});

describe("e-mail", () => {
  it("valida o formato", () => {
    expect(validateEmail("pessoa@exemplo.com")).toBeNull();
    expect(validateEmail("pessoa@")).not.toBeNull();
  });
});

describe("foto de perfil", () => {
  it("aceita JPG, PNG e WEBP de até 2 MB", () => {
    expect(validateAvatarFile({ type: "image/png", size: 2 * 1024 * 1024 })).toBeNull();
    expect(validateAvatarFile({ type: "image/webp", size: 1000 })).toBeNull();
  });

  it("recusa outros formatos e arquivos acima de 2 MB", () => {
    expect(validateAvatarFile({ type: "image/gif", size: 1000 })).not.toBeNull();
    expect(validateAvatarFile({ type: "image/jpeg", size: 2 * 1024 * 1024 + 1 })).not.toBeNull();
  });
});
