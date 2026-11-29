import type { Meta, StoryObj } from "@storybook/react";

import VhsTape from "@/animata/image/vhs-tape";

const meta = {
  title: "Image/VHS Tape",
  component: VhsTape,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    wear: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    bleed: { control: { type: "range", min: 0, max: 32, step: 1 } },
    tracking: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    media: { control: "inline-radio", options: ["image", "video"] },
  },
} satisfies Meta<typeof VhsTape>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmXp6StB1i36XHbbmppop5AwtQgnyom8bYTZqPkLVNGJnk?w=1000";
const photo =
  "https://assets.lummi.ai/assets/QmZBpAeh18DHxVNEEcJErt1UXGjZYCedSidJ6cybrDZdeS?w=1000";
const video = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

export const Primary: Story = {
  args: {
    src,
    alt: "Illustrated woman in a yellow coat, played back from tape",
    wear: 0.5,
    bleed: 6,
    tracking: 0.4,
    media: "image",
    className: "aspect-[4/3] w-[min(560px,90vw)] rounded-lg",
  },
};

export const Wear: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(860px,94vw)] grid-cols-1 gap-3 sm:grid-cols-3">
      {[0.15, 0.5, 0.9].map((wear) => (
        <figure key={wear} className="flex flex-col gap-2">
          <VhsTape
            {...args}
            wear={wear}
            alt={`Illustrated woman on tape with wear ${wear}`}
            className="aspect-[4/3] w-full rounded-md"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">wear {wear}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Worn: Story = {
  args: {
    src: photo,
    alt: "Purple and yellow pansies on a worn tape",
    wear: 0.9,
    bleed: 14,
    tracking: 0.8,
    className: "aspect-[4/3] w-[min(560px,90vw)] rounded-lg",
  },
};

export const Video: Story = {
  args: {
    src: video,
    alt: "Flowers played back from tape",
    media: "video",
    wear: 0.5,
    bleed: 6,
    tracking: 0.4,
    className: "aspect-video w-[min(640px,92vw)] rounded-lg",
  },
};
