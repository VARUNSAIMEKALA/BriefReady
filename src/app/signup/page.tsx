import { Auth } from "@/frontend/features/Public";

export const metadata = {
  title: "Create account — BriefReady",
};

export default function Page() {
  return <Auth route="signup" />;
}
