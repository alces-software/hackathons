import { ElfTracker } from "../../elfTracker";

export const instant = false;

export default async function HostRoom({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ElfTracker kind="host" code={code.toUpperCase()} />;
}
