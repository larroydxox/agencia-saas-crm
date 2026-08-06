/** @type {import('next').NextConfig} */
const nextConfig = {
  // bullmq/ioredis têm dependências opcionais nativas (ex: cliente do
  // valkey-glide) que não precisam — e não devem — passar pelo bundler do
  // Next. Mantê-las externas evita warnings de build inofensivos e reduz o
  // tamanho do bundle do servidor.
  experimental: {
    serverComponentsExternalPackages: ["bullmq", "ioredis"],
  },
};

export default nextConfig;
