import Workspace from "../../../components/Workspace";
export default async function Page({ params }) {
  const { id } = await params;
  return <Workspace key={id} boardId={id} />;
}
