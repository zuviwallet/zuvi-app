import { UserRound } from "lucide-react";

export function Avatar({ photo }: { photo?: string }) {
  return <span className="pic">{photo ? <img src={photo} alt="" /> : <UserRound size={34} />}</span>;
}
