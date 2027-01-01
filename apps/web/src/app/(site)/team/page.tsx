import { TeamPage } from "@/features/public-information/team-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("team");
}

export default function Page() {
  return <TeamPage />;
}
