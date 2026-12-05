import WaveReveal from "@/animata/text/wave-reveal";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Wave Reveal",
  component: WaveReveal,
  argTypes: {
    direction: {
      control: { type: "select" },
      options: ["up", "down"],
    },
    mode: {
      control: { type: "select" },
      options: ["letter", "word"],
    },
  },
} satisfies Meta<typeof WaveReveal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Hello World",
    direction: "down",
    mode: "letter",
    duration: "1000ms",
    delay: 0,
    blur: true,
    className: "text-foreground",
  },
};
