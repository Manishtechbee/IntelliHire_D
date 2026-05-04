"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BotIcon, FileTextIcon, VideoIcon, CodeIcon, UsersIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

import { authClient } from "@/lib/auth-client";
import { DashboardUserButton } from "./dashboard-user-button";

export const DashboardSidebar = () => {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);
  
  const user = session?.user as { role: string } | undefined;
  const role = user?.role || "participant";

  if (!hasMounted) {
    return (
      <Sidebar>
        <SidebarHeader className="text-sidebar-accent-foreground">
          <Link href="/" className="flex items-center gap-2 px-2 pt-2">
            <Image src="/logo.svg" height={36} width={36} alt="IntelliHire" />
            <p className="text-2xl font-semibold">IntelliHire</p>
          </Link>
        </SidebarHeader>
      </Sidebar>
    );
  }

  const sidebarItems = [
    {
      icon: VideoIcon,
      label: "Mock Interview",
      href: "/meetings",
      roles: ["participant"],
    },
    {
      icon: UsersIcon,
      label: role === "recruiter" ? "Interviews" : "My Interviews",
      href: "/interviews",
      roles: ["recruiter", "participant"],
    },
    {
      icon: BotIcon,
      label: "AI Agents",
      href: "/agents",
      roles: ["participant"],
    },
    {
      icon: FileTextIcon,
      label: "Resume Analyzer",
      href: "/resume-analyzer",
      roles: ["participant"],
    },
    {
      icon: CodeIcon,
      label: "Code Editor",
      href: "/code-editor",
      roles: ["participant"],
    },
  ].filter(item => item.roles.includes(role));

  return (
    <Sidebar>
      <SidebarHeader className="text-sidebar-accent-foreground">
        <Link href="/" className="flex items-center gap-2 px-2 pt-2">
          <Image src="/logo.svg" height={36} width={36} alt="IntelliHire" />
          <p className="text-2xl font-semibold">IntelliHire</p>
        </Link>
      </SidebarHeader>
      <div className="px-4 py-2">
        <Separator className="opacity-10 text-[#5D6B68]" />
      </div>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {sidebarItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    className={cn(
                      "h-10 hover:bg-linear-to-r/oklch border border-transparent hover:border-[#5D6B68]/10 from-sidebar-accent from-5% via-30% via-sidebar/50 to-sidebar/50",
                      pathname === item.href && "bg-linear-to-r/oklch border-[#5D6B68]/10"
                    )}
                    isActive={pathname === item.href}
                  >
                    <Link href={item.href}>
                      <item.icon className="size-5" />
                      <span className="text-sm font-medium tracking-tight">
                        {item.label}
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="text-white">
        <div className="flex w-full mt-auto">
          <DashboardUserButton />
        </div>
      </SidebarFooter>
    </Sidebar>
  )
};
