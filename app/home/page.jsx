'use client';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Sheet, SheetTrigger, SheetContent } from "@/components/ui/sheet";
import { Menu, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FaReddit, FaTelegramPlane } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import Login from "../login/page";
import Image from "next/image"; // ✅ Next.js optimized image component


export default function Home() {
  return (
    <header className="bg-[#1C1C1E] text-[#F1F1F1] shadow-md px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Left: Logo */}
        <Link href="/genres" className="flex items-center space-x-2">
  <Image
    src="/logo.png" // public folder se path
    alt="SakuraTV Logo"
    width={40}       // adjust size
    height={40}
  />
</Link>

        {/* Center: Search bar (mobile & desktop) */}
        <div className="flex-1 mx-4">
          <div className="relative w-full max-w-[550px] mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/60" />
            <Input
              type="search"
              placeholder="Search for anime..."
              className="w-full pl-10 text-[#F1F1F1] bg-[#0B1521] placeholder:text-white/50 focus-visible:ring-[#26C6DA] focus-visible:ring-2"
            />
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center space-x-2">
          {/* Mobile View: Hamburger */}
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-[#F1F1F1] bg-[#FFD1C03C] hover:bg-[#FFD1C03C]"
                >
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                {/* You can add menu links inside here */}
                <div className="flex flex-col gap-4 mt-6">
                  <Link href="/popular">Popular</Link>
                  <Link href="/latest">Latest</Link>
                  <Link href="/genres">Genres</Link>
                  <Link href="/search">Search</Link>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop View: Navigation Links */}
          <div className="hidden md:flex items-center space-x-2">
            {["popular", "latest", "genres", "search"].map((page) => (
              <Link key={page} href={`/${page}`}>
                <Button
                  variant="ghost"
                  className="text-[#F1F1F1] hover:bg-[#26C6DA]/10"
                >
                  {page.charAt(0).toUpperCase() + page.slice(1)}
                </Button>
              </Link>
            ))}
          </div>

          {/* Avatar / Login */}
          <Login />
        </div>
      </div>
    </header>
  );
}

