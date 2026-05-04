import { SidebarProvider } from "@/components/ui/sidebar";

import { DashboardNavbar } from "@/modules/dashboard/ui/components/dashboard-navbar";
import { DashboardSidebar } from "@/modules/dashboard/ui/components/dashboard-sidebar";

interface Props {
  children: React.ReactNode;
}

const Layout = ({ children }: Props) => {
  return ( 
    <SidebarProvider>
      <DashboardSidebar />
      <main className="flex-1 flex flex-col min-h-screen bg-muted">
        <DashboardNavbar />
        <div className="flex-1 flex flex-col">
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
};
 
export default Layout;
