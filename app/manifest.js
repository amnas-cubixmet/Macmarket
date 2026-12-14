export default function manifest() {
  return { name: 'MACMARKET', short_name: 'MACMARKET', start_url: '/', display: 'standalone',
    theme_color: '#172321', background_color: '#fafaf7',
    icons: [192, 512].map((size) => ({ src: '/app-icon-' + size + '.png', sizes: size + 'x' + size, type: 'image/png', purpose: 'any maskable' })),
  };
}
