import { Auth } from "@/frontend/features/Public";

export const metadata = {
  title: "Set new password — BriefReady",
};

export default function Page() {
  return <Auth route="reset-password" />;
}
