// Self-hosted fonts (OFL, files in app/fonts). Loading them locally keeps builds independent of
// Google Fonts, whose extension-less file URLs break next/font/google in Next 14.2 builds.
import localFont from 'next/font/local';

export const display = localFont({ src: './fonts/fraunces.woff2', weight: '400 500', variable: '--font-display', display: 'swap' });
export const sans = localFont({ src: './fonts/instrument-sans.woff2', weight: '400 600', variable: '--font-sans', display: 'swap' });
export const mono = localFont({
  src: [
    { path: './fonts/ibm-plex-mono-400.woff2', weight: '400' },
    { path: './fonts/ibm-plex-mono-500.woff2', weight: '500' },
  ],
  variable: '--font-mono',
  display: 'swap',
});
export const rozha = localFont({ src: './fonts/rozha-one-400.woff2', weight: '400', display: 'swap' });
// Arabic subset only: it is used for Arabic labels and signage
export const reemKufi = localFont({ src: './fonts/reem-kufi-arabic.woff2', weight: '600 700', display: 'swap' });
