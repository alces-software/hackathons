import { PlayerJoinPanel } from "../../elfPlayerPortal";

export const instant = false;

export default async function PlayerPicker({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PlayerJoinPanel code={code.toUpperCase()} />;
}
