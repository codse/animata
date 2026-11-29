import type { Meta, StoryObj } from "@storybook/react";

import CrtScreen from "@/animata/image/crt-screen";

const meta = {
  title: "Image/CRT Screen",
  component: CrtScreen,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    mask: { control: "inline-radio", options: ["aperture", "slot", "dot"] },
    scanline: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    curvature: { control: { type: "range", min: 0, max: 0.3, step: 0.01 } },
    glow: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    lineHeight: { control: { type: "range", min: 1, max: 8, step: 1 } },
    media: { control: "inline-radio", options: ["image", "video"] },
  },
} satisfies Meta<typeof CrtScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmRZaiQGpda6yoYTKBQTC8bsiJ3Xki3u6VT1g3FsBqBpjn?w=1000";
const video = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

export const Primary: Story = {
  args: {
    src,
    alt: "Portrait on a cathode-ray tube",
    mask: "aperture",
    scanline: 0.5,
    curvature: 0.12,
    glow: 0.35,
    lineHeight: 3,
    media: "image",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

export const Masks: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(760px,92vw)] grid-cols-3 gap-3">
      {(["aperture", "slot", "dot"] as const).map((mask) => (
        <figure key={mask} className="flex flex-col gap-2">
          <CrtScreen
            {...args}
            mask={mask}
            alt={`Portrait through a ${mask} phosphor mask`}
            className="aspect-[4/5] w-full rounded-md"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">{mask}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Phosphor: Story = {
  args: {
    src,
    alt: "Portrait on a green phosphor tube",
    mask: "aperture",
    scanline: 0.55,
    curvature: 0.12,
    glow: 0.4,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#04110a] text-[#9dffb0]",
  },
};

export const ContactSheet: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(960px,94vw)] grid-cols-3 gap-2 sm:grid-cols-4">
      {Array.from({ length: 12 }, (_, i) => (
        <CrtScreen
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length sheet
          key={i}
          {...args}
          mask={(["aperture", "slot", "dot"] as const)[i % 3]}
          scanline={0.2 + (i % 4) * 0.2}
          curvature={0.04 + (i % 3) * 0.08}
          glow={(i % 5) * 0.2}
          lineHeight={2 + (i % 3)}
          alt={`Contact sheet frame ${i + 1}`}
          className="aspect-square w-full rounded-sm"
        />
      ))}
    </div>
  ),
};

export const Video: Story = {
  args: {
    src: video,
    alt: "Flowers playing on a cathode-ray tube",
    media: "video",
    mask: "aperture",
    scanline: 0.45,
    curvature: 0.1,
    glow: 0.4,
    className: "aspect-video w-[min(640px,92vw)] rounded-lg",
  },
};
