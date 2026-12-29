import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const vendorPackages = {
  group: ["@supabase/*", "drizzle-orm", "drizzle-orm/*", "@aws-sdk/*", "better-auth", "better-auth/*", "nodemailer", "nodemailer/*", "aws4fetch"],
  message: "Thư viện của nhà cung cấp chỉ được dùng trong src/infrastructure.",
};
// "postgres" phải khớp chính xác, nếu không sẽ chặn nhầm thư mục infrastructure/postgres.
const driver = { name: "postgres", message: vendorPackages.message };
const infrastructure = {
  group: ["@/infrastructure/*", "**/infrastructure/**"],
  message: "Đi qua src/server/container.ts, không gọi thẳng infrastructure.",
};

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "next-env.d.ts", ".netlify/**", ".vercel/**"] },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/infrastructure/**"],
    rules: { "no-restricted-imports": ["error", { paths: [driver], patterns: [vendorPackages] }] },
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { paths: [driver], patterns: [vendorPackages, infrastructure] }] },
  },
  {
    files: ["src/core/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [driver],
          patterns: [
            vendorPackages,
            infrastructure,
            { group: ["next", "next/*", "react", "@/app/*", "@/server/*"], message: "core không phụ thuộc framework." },
          ],
        },
      ],
    },
  },
  {
    // SDK Supabase không được dùng ở bất kỳ đâu, kể cả infrastructure.
    files: ["src/infrastructure/**/*.ts", "scripts/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@supabase/*"], message: "Dùng PostgreSQL và S3 chuẩn. Xem docs/kien-truc.md." }] },
      ],
    },
  },
];

export default config;
