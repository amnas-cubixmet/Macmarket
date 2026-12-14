import './globals.css';
import RegisterWorker from './register-worker';
const publicUrl = process.env.STORE_URL;
export const metadata = {
  metadataBase: publicUrl ? new URL(publicUrl) : undefined,
  title: 'MACMARKET',
  description: 'Browse products at MACMARKET.',
};
export default function Layout({ children }) {
  return <html lang="en"><body>{children}<RegisterWorker /></body></html>;
}
