import "@/styles/globals.css";
import AuthGuard from "@/components/AuthGuard";

export default function App({ Component, pageProps }) {
  return (
    <AuthGuard>
      <Component {...pageProps} />
    </AuthGuard>
  );
}
