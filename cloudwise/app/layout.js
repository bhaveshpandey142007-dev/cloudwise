import './globals.css';

export const metadata = { title: 'CloudWise', description: 'Cloud service model and cost advisor' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <a href="/"><b>CloudWise</b></a>
          <a href="/compare">Compare</a>
          <a href="/how-we-decide">How we decide</a>
        </nav>
        <main>{children}</main>
        <footer>All prices are from the fictional ABES Cloud rate card. Nothing is charged.</footer>
      </body>
    </html>
  );
}
