"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4 flex">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <span className="font-bold">Acme</span>
            <span className="hidden text-sm text-muted-foreground md:inline">Dashboard</span>
          </Link>
        </div>
        <nav className="hidden flex-1 items-center space-x-6 text-sm font-medium md:flex">
          <Link href="/" className="transition-colors hover:text-foreground/80 text-foreground">Overview</Link>
          <Link href="/settings" className="text-foreground/60 transition-colors hover:text-foreground/80">Settings</Link>
          <Link href="/billing" className="text-foreground/60 transition-colors hover:text-foreground/80">Billing</Link>
        </nav>
        <div className="flex flex-1 items-center justify-end space-x-2">
          <Button variant="ghost" className="md:hidden" aria-label="Toggle Menu" onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>
      <div className={cn("border-b md:hidden", open ? "block" : "hidden")}
        onClick={() => setOpen(false)}>
        <div className="container grid gap-4 py-4">
          <Link href="/" className="text-sm font-medium">Overview</Link>
          <Link href="/settings" className="text-sm font-medium">Settings</Link>
          <Link href="/billing" className="text-sm font-medium">Billing</Link>
        </div>
      </div>
    </header>
  );
}
