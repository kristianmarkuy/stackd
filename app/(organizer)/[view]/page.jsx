import { notFound } from "next/navigation";
import { OrganizerScreen } from "../../../components/Workspace";
export const dynamicParams = false;

const views = ["home", "live", "queue", "players", "create"];
export function generateStaticParams() {
  return views.map((view) => ({ view }));
}
export default async function Page({ params }) {
  const { view } = await params;
  if (!views.includes(view)) notFound();
  return <OrganizerScreen view={view} />;
}
