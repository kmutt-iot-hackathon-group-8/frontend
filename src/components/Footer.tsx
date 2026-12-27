import { Link } from "react-router-dom";

export default function Footer({ className = "" }: { className?: string }) {
  return (
    <footer className={`flex justify-center gap-6 px-4 ${className}`}>
      <Link to="/privacy" className="link inline-flex min-h-11 items-center">Privacy</Link>
      <Link to="/terms" className="link inline-flex min-h-11 items-center">Terms</Link>
    </footer>
  );
}
