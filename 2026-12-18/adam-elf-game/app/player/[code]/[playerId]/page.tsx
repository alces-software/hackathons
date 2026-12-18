import { PlayerPortal } from "../../../elfPlayerPortal";

export const instant = false;

export default async function PlayerSeat({ params }: { params: Promise<{ code: string; playerId: string }> }) {
  const { code, playerId } = await params;
  return <PlayerPortal code={code.toUpperCase()} playerId={playerId} />;
}
