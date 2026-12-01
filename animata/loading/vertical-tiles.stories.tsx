import type { Meta, StoryObj } from "@storybook/react";
import VerticalTiles from "@/animata/loading/vertical-tiles";

const meta = {
  title: "Loading/Vertical Tiles",
  component: VerticalTiles,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    tileClassName: { control: "text" },
    minTileWidth: { control: { type: "number", min: 20, max: 200, step: 1 } },
    animationDuration: { control: { type: "number", min: 0.1, max: 5, step: 0.1 } },
    animationDelay: { control: { type: "number", min: 0, max: 2, step: 0.1 } },
    stagger: { control: { type: "number", min: 0, max: 2, step: 0.1 } },
  },
} satisfies Meta<typeof VerticalTiles>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    tileClassName: "bg-linear-to-r from-zinc-100 to-zinc-300 dark:from-zinc-700 dark:to-zinc-900",
    minTileWidth: 32,
    animationDuration: 0.5,
    animationDelay: 1,
    stagger: 0.05,
    children: (
      <div className="flex h-full w-full items-center justify-center bg-zinc-100 p-24 dark:bg-zinc-800">
        <p className="text-[22px] font-semibold tracking-tight text-zinc-900 dark:text-white">
          Welcome to our amazing website!
        </p>
      </div>
    ),
  },
};

export const Narrow: Story = {
  args: {
    tileClassName: "bg-linear-to-r from-zinc-100 to-zinc-300",
    minTileWidth: 16,
    animationDuration: 0.5,
    animationDelay: 1,
    stagger: 0.05,
    children: (
      <div className="flex h-96 w-28 items-center justify-center bg-zinc-800 p-24">
        <p className="text-center text-[22px] font-semibold tracking-tight text-white">
          Welcome to our amazing website!
        </p>
      </div>
    ),
  },
};
