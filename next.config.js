/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Cho phép truy cập dev server từ mọi IP LAN (IP đổi liên tục). Chỉ áp dụng ở dev.
  // '*.*.*.*' khớp mọi địa chỉ IPv4 (Next dựng regex thay '*' -> '[^.]*').
  allowedDevOrigins: ['*.*.*.*'],
};

module.exports = nextConfig;
