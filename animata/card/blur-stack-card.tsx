"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface RowProps {
  color: string;
  title: string;
  value: string;
}

const initialCards = [
  {
    id: 11,
    title: "Colors",
    color: "bg-muted",
  },
  {
    id: 22,
    title: "System Design",
    color: "bg-blue-100 dark:bg-blue-950",
  },
  {
    id: 33,
    title: "Theming",
    color: "bg-indigo-100 dark:bg-indigo-950",
  },
];

const Row = ({ color, title, value }: RowProps) => {
  return (
    <div className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg bg-card/75 px-3">
      <div className="flex items-center gap-3 text-[15px] font-medium">
        <span className={cn("size-4 rounded-sm", color)} />
        {title}
      </div>
      <span className="text-[13px] text-muted-foreground">{value}</span>
    </div>
  );
};
export default function BlueStackCards() {
  const [cards, setCards] = useState(initialCards);

  const handleCardClick = (index: number) => {
    setCards((prevCards) => {
      const updatedCards = [...prevCards];
      const [clickedCard] = updatedCards.splice(index, 1);
      updatedCards.push(clickedCard);
      return updatedCards;
    });
  };
  return (
    <div className="h-[30rem] w-full">
      <div className="relative flex h-full w-full items-center justify-center">
        {cards.map((card, index) => (
          <button
            type="button"
            key={`blur_card_${card.id}`}
            aria-label={`Select ${card.title} card`}
            className={cn("absolute mx-auto border-0 bg-transparent p-0 text-left", {
              "blur-[2px]": index !== 0,
            })}
            style={{
              transform: `translateY(${index}px) translateX(-${index * 50}px)`,
              zIndex: cards.length - index,
              height: 384 - index * 48,
              width: 420 - index * 48,
            }}
            onClick={() => {
              handleCardClick(index);
            }}
          >
            <motion.div
              whileTap={{
                y: -550,
                transition: {
                  duration: 0.6,
                },
              }}
              className={cn(
                "h-full w-full cursor-pointer overflow-y-auto rounded-xl p-6 text-foreground shadow-sm",
                card.color,
              )}
            >
              <div className="group/blur h-full backdrop-blur-sm">
                <h2 className="text-lg font-semibold leading-tight">{card.title}</h2>
                <p className="mt-1 text-[15px] text-muted-foreground">
                  System of colors built out of brand.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Row color="bg-red-600" title="Red" value="Value: #C80036" />
                  <Row color="bg-pink-600" title="Pink" value="Value: #FF0080" />
                  <Row color="bg-green-600" title="Green" value="Value: #16A34A" />
                  <Row color="bg-orange-500" title="Orange" value="Value: #FF7F3E" />
                </div>
              </div>
            </motion.div>
          </button>
        ))}
      </div>
    </div>
  );
}
