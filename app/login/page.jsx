'use client';
import { useRouter } from 'next/navigation';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useProfileStore } from "@/lib/profileStore";

export default function Login() {
  const router = useRouter();
  const profileImage = useProfileStore((state) => state.profileImage);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="w-10 h-10 rounded-full bg-[#FFFFFF22] text-white p-4 hover:bg-[#26c5da85]">
          <Avatar className="rounded-lg">
            <AvatarImage className="rounded-full w-10" src={profileImage} alt="profile" />
            <AvatarFallback>ER</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56 p-2 space-y-1">
        <DropdownMenuItem onClick={() => router.push('/settings')}>Settings</DropdownMenuItem>
        <DropdownMenuItem>Logout</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
