import { notFound } from "next/navigation";
import Workspace from "../../components/Workspace";
const views = ["home", "live", "queue", "players", "create"];
export function generateStaticParams() {
  return views.map((view) => ({ view }));
}
export default async function Page({ params }) {
  const { view } = await params;
  if (!views.includes(view)) notFound();
  return <Workspace view={view} />;
}
