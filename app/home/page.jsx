import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Sheet, SheetTrigger, SheetContent } from "@/components/ui/sheet";
import { Menu, Flame, Clock, Layers, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FaReddit, FaTelegramPlane} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import Login from "../login/page";



export default function Home() {
  return (
    <div className="header overflow-x-hidden ">
      <nav className="bg-[#1C1C1E] text-[#F1F1F1] p-4 shadow-md">
        <div className="container mx-auto flex items-center">
          <Link href="/genres" className="text-white hover:bg-[#26C6DA]/10">
            sakuraTV
          </Link>
          <div className="translate-x-[700px] flex space-x-4">
            <div className="relative w-[550px] max-w-md mx-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/60" />
              <Input
                type="search"
                placeholder="Search for anime..."
                className="pl-10 text-[#F1F1F1] bg-[#0B1521] placeholder:text-white/50 focus-visible:ring-[#26C6DA] focus-visible:ring-2"
              />
            </div>
            <Link href="/popular">
              <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10">Popular</Button>
            </Link>
            <Link href="/latest">
              <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10">Latest</Button>
            </Link>
            <Link href="/genres">
              <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10">Genres</Button>
            </Link>
            <Link href="/search">
              <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10">Search</Button>
            </Link>
            
          <Login />


            <Sheet>
              <SheetTrigger>
                <Button variant="ghost" className="text-[#F1F1F1] bg-[#FFD1C03C] hover:bg-[#FFD1C03C] -translate-x-441">
                  <Menu className="w-6 h-6"/>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="bg-[rgba(11,21,33,0.75)] backdrop-blur-md border-r border-white/10 text-[#F1F1F1]">
                <div className="flex flex-col space-y-4 mt-10">
                  <Link href="/popular">
                    <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10 w-full justify-start">
                      <Flame className="w-5 h-5 mr-2" /> Popular
                    </Button>
                  </Link>
                  <Link href="/latest">
                    <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10 w-full justify-start">
                      <Clock className="w-5 h-5 mr-2" /> Latest
                    </Button>
                  </Link>
                  <Link href="/genres">
                    <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10 w-full justify-start">
                      <Layers className="w-5 h-5 mr-2" /> Genres
                    </Button>
                  </Link>
                  <Link href="/search">
                    <Button variant="ghost" className="text-[#F1F1F1] hover:bg-[#26C6DA]/10 w-full justify-start">
                      <Search className="w-5 h-5 mr-2" /> Search
                    </Button>
                  </Link>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
<div className="flex space-x-3 translate-x-[290px] -translate-y-13 h-[37px] w-[140px]">
<Button variant="ghost" size="icon" asChild>
  <a href="https://reddit.com" target="_blank" rel="noopener noreferrer">
    <FaReddit className="h-6 w-6 text-orange-600" />
  </a>
</Button>


 <Button variant="ghost" size="icon" asChild>
  <a href="https://twitter.com/yourprofile" target="_blank" rel="noopener noreferrer">
    <FaXTwitter className="h-6 w-6 text-black" />
  </a>
</Button>

<Button variant="ghost" size="icon" asChild>
  <a href="https://t.me/yourusername" target="_blank" rel="noopener noreferrer">
    <FaTelegramPlane className="h-12 w-12 text-sky-500" />
  </a>
</Button>
</div>
    </div>
  );
}
