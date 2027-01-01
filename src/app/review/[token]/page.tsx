import { Portal } from "@/frontend/features/Public";

export const metadata = {
  title: "Client Review — BriefReady",
};

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <Portal token={token} />;
}
