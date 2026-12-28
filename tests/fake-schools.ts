import type { School } from "@/core/listings/types";

export const school = (code: string, overrides: Partial<School> = {}): School => ({
  code, name: code.toUpperCase(), campus: null, type: "dai_hoc", ward: "Phường A", streets: [], latitude: 10.77, longitude: 106.66, ...overrides,
});
