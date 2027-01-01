import { Auth } from "@/frontend/features/Public";

export const metadata = {
  title: "Recover password — BriefReady",
};

export default function Page() {
  return <Auth route="forgot-password" />;
}
