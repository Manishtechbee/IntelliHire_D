import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { HomeView } from "@/modules/home/ui/views/home-view";

const Page = async () => {
  await auth.api.getSession({
    headers: await headers(),
  });

  return <HomeView />;
};

export default Page;
