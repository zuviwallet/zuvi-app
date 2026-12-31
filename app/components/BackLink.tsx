import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

// The one "back to wallet" control, so every page looks the same.
export default function BackLink() {
  return <Link to="/wallet" className="back-link"><ArrowLeft size={18} />Back to wallet</Link>;
}
