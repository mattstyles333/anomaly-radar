import { Link } from "@tanstack/react-router";
import type { Catalog } from "./model";

export function BuilderLink({ handle, data }: { handle: string; data: Catalog }) {
  const person = data.people.get(handle);
  if (!person || person.isOrg) return <span>{handle}</span>;
  return <Link to="/team" search={{ builder: handle }} title={person.name}
    aria-label={`View ${person.name} (@${handle}) on the team`}
    className="relative grid size-11 place-items-center rounded-full text-[10px] hover:bg-white/10 sm:size-8">
    <span aria-hidden>{handle.slice(0, 2).toUpperCase()}</span>
    {person.avatar && <img width="24" height="24" src={person.avatar} alt="" loading="lazy"
      onError={e => e.currentTarget.hidden = true} className="portrait-mono absolute size-6 rounded-full" />}
  </Link>;
}
