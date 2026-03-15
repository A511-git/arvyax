import "./globals.css";

export const metadata = {
  title: "ArvyaX Journal",
  description: "AI-Assisted Nature Journal",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
