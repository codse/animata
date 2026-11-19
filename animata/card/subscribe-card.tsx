import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SubscribeCardProps {
  title?: string;
  placeholder?: string;
  buttonText?: string;
}

export default function SubscribeCard({
  title = "Want to read the rest?",
  placeholder = "justin@buttondown.email",
  buttonText = "Subscribe for $5/mo",
}: SubscribeCardProps) {
  return (
    <div className="flex w-[420px] max-w-full -skew-x-3 skew-y-2 flex-col gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm transition-transform duration-300 hover:skew-x-0 hover:skew-y-0">
      <h3 className="text-lg font-semibold leading-tight">{title}</h3>
      <div className="flex flex-col gap-2">
        <Input placeholder={placeholder} className="bg-muted text-[15px] md:text-[15px]" />
        <Button
          className="group/subscribe relative cursor-pointer bg-primary text-[15px] text-primary-foreground transition-colors duration-300 hover:bg-green-600 hover:text-white"
          aria-label={buttonText}
        >
          <Check className="absolute left-3 opacity-0 transition-opacity duration-300 group-hover/subscribe:opacity-100" />
          <p className="pl-4 hover:font-semibold">{buttonText}</p>
        </Button>
      </div>
    </div>
  );
}
