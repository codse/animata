import type { Meta, StoryObj } from "@storybook/react";

import AsciiImage from "@/animata/image/ascii-image";

const meta = {
  title: "Image/ASCII Image",
  component: AsciiImage,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    charset: { control: "inline-radio", options: ["ascii", "blocks", "braille"] },
    size: { control: { type: "range", min: 6, max: 32, step: 1 } },
    color: { control: "inline-radio", options: ["ink", "source"] },
    contrast: { control: { type: "range", min: 0.5, max: 2.5, step: 0.05 } },
  },
} satisfies Meta<typeof AsciiImage>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmViMudCzjKQT6HNYuX7uTwCeR3Zh9o6zHnQrwWySndgkq?w=1000";
const subject = "Woman in a wide-brimmed hat, in black and white";

export const Primary: Story = {
  args: {
    src,
    alt: `${subject}, drawn in text characters`,
    charset: "ascii",
    size: 12,
    color: "ink",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

const charsets = ["ascii", "blocks", "braille"] as const;

export const Charsets: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(860px,94vw)] grid-cols-1 gap-3 sm:grid-cols-3">
      {charsets.map((charset) => (
        <figure key={charset} className="flex flex-col gap-2">
          <AsciiImage
            {...args}
            charset={charset}
            size={10}
            alt={`${subject}, drawn in ${charset} characters`}
            className="aspect-[4/5] w-full rounded-md"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">{charset}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Terminal: Story = {
  args: {
    src,
    alt: `${subject}, in green characters on black`,
    charset: "ascii",
    size: 10,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#07110b] text-[#5cff8a]",
  },
};

export const SourceColor: Story = {
  args: {
    src: "https://assets.lummi.ai/assets/QmYirdHeh2gpyqy7jQxPHFqkLP1dHEgNXYwEG3DfUnLWv6?w=1000",
    alt: "Lemon and grapefruit drawn in characters colored by the photo",
    charset: "blocks",
    size: 9,
    color: "source",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};
