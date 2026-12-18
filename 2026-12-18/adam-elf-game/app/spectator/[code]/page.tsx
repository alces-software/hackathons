import { ElfTracker } from "../../elfTracker";

export const instant = false;

export default async function SpectatorRoom({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ElfTracker kind="spectator" code={code.toUpperCase()} />;
}
