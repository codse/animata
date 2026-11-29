import type { Meta, StoryObj } from "@storybook/react";

import SmearImage from "@/animata/image/smear-image";

const meta = {
  title: "Image/Smear Image",
  component: SmearImage,
  parameters: { layout: "centered", variants: { arg: "preset" } },
  tags: ["autodocs"],
  argTypes: {
    preset: { control: "inline-radio", options: ["storm", "drift", "ghost"] },
    direction: { control: "inline-radio", options: [undefined, "horizontal", "vertical"] },
    length: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    bands: { control: { type: "range", min: 1, max: 160, step: 1 } },
    grain: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
  },
} satisfies Meta<typeof SmearImage>;

export default meta;
type Story = StoryObj<typeof meta>;

const src =
  "https://images.unsplash.com/photo-1718792679559-5cfd607bb564?w=1000&q=80&auto=format&fit=crop";

export const Primary: Story = {
  args: {
    src,
    alt: "Bird in flight dragged into horizontal streaks",
    preset: "drift",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

export const Presets: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(860px,94vw)] grid-cols-1 gap-3 sm:grid-cols-3">
      {(["storm", "drift", "ghost"] as const).map((preset) => (
        <figure key={preset} className="flex flex-col gap-2">
          <SmearImage
            {...args}
            preset={preset}
            alt={`Bird in flight with the ${preset} smear`}
            className="aspect-[4/5] w-full rounded-md"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">{preset}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const CustomColors: Story = {
  args: {
    src,
    alt: "Bird in flight smeared through a navy, coral, and cream tone map",
    preset: "drift",
    colors: ["#14213d", "#fc7a57", "#fdf0d5"],
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};
