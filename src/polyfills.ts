import { randomUUID } from "expo-crypto";

// Hermes não expõe crypto.randomUUID, usado por gerarId.
const g = globalThis as unknown as { crypto?: { randomUUID?: () => string } };
if (!g.crypto?.randomUUID) {
  g.crypto = { ...g.crypto, randomUUID };
}
