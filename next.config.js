/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Cho phép truy cập dev server từ các máy khác trong LAN (điện thoại/máy khác).
  // Lưu ý: IP LAN do DHCP cấp có thể đổi — cập nhật lại nếu `next dev` báo IP khác.
  allowedDevOrigins: ['192.168.2.141', '192.168.2.238'],
};

module.exports = nextConfig;
