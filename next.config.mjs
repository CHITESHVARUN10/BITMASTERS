export default {
  devIndicators: false,
  serverExternalPackages: [
    'pdfkit',
    'imapflow',
    'mailparser',
    'nodemailer',
    'mongodb',
    'passport',
    'passport-local',
  ],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ]
  },
}
