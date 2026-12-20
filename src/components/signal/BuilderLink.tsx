import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { Catalog } from "./model";

export function BuilderLink({ handle, data }: { handle: string; data: Catalog }) {
  const person = data.people.get(handle);
  const [failed, setFailed] = useState(false);
  if (!person || person.isOrg) return <span>{handle}</span>;
  return <Link to="/team" search={{ builder: handle }} title={person.name}
    aria-label={`View ${person.name} (@${handle}) on the team`}
    className="relative grid size-11 place-items-center rounded-full text-[10px] hover:bg-white/10 sm:size-8">
    {person.avatar && !failed
      ? <img width="24" height="24" src={person.avatar} alt="" loading="lazy"
          onError={() => setFailed(true)} className="portrait-mono size-6 rounded-full" />
      : handle.slice(0, 2)}
  </Link>;
}
