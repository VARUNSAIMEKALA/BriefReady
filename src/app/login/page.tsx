import { Auth } from "@/frontend/features/Public";

export const metadata = {
  title: "Sign in — BriefReady",
};

export default function Page() {
  return <Auth route="login" />;
}
