import type { Meta, StoryObj } from "@storybook/react";
import FlipCard from "@/animata/card/flip-card";

const meta = {
  title: "Card/Flip Card",
  component: FlipCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    rotate: { control: { type: "select" }, options: ["x", "y"] },
  },
} satisfies Meta<typeof FlipCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    rotate: "y",
  },
  render: ({ rotate }) => (
    <FlipCard rotate={rotate}>
      <FlipCard.Front className="overflow-hidden rounded-4xl [corner-shape:squircle] shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]">
        <img
          src="https://images.unsplash.com/photo-1525373698358-041e3a460346?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
          alt="A laptop with code on screen"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute inset-x-6 bottom-6 flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
            Topic
          </span>
          <span className="text-2xl font-semibold leading-tight tracking-tight text-white">
            Programming
          </span>
        </div>
      </FlipCard.Front>
      <FlipCard.Back className="flex flex-col rounded-4xl [corner-shape:squircle] bg-card p-6 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-zinc-900">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Topic
        </span>
        <h3 className="mt-1.5 text-2xl font-semibold leading-tight tracking-tight">
          What is programming?
        </h3>
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
          Writing step-by-step instructions, called programs, that a computer follows to perform a
          task.
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-[13px] font-medium">
          <span className="text-muted-foreground">3 min read</span>
          <span aria-hidden>&rarr;</span>
        </div>
      </FlipCard.Back>
    </FlipCard>
  ),
};

export const Secondary: Story = {
  args: {
    rotate: "x",
  },
  render: ({ rotate }) => (
    <FlipCard rotate={rotate}>
      <FlipCard.Front>
        <img
          src="https://images.unsplash.com/photo-1717966313670-a42f6908be92?q=80&w=600&auto=format&fit=crop&ixlib=rb-4.0.3"
          alt="Bibek Bhattarai"
          className="h-full w-full rounded-4xl [corner-shape:squircle] object-cover shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]"
        />
        <div className="absolute inset-x-6 bottom-6 text-lg font-semibold leading-tight text-white">
          Bibek Bhattarai
        </div>
      </FlipCard.Front>
      <FlipCard.Back className="rounded-4xl [corner-shape:squircle] bg-black/80 p-6 text-white shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]">
        <div className="flex min-h-full flex-col gap-2">
          <h1 className="text-lg font-semibold leading-tight text-white">Software Engineer</h1>
          <p className="mt-1 border-t border-white/20 pt-4 text-[15px] text-white/80">
            I am a full-stack developer with a passion for building beautiful and functional
            applications.
          </p>
        </div>
      </FlipCard.Back>
    </FlipCard>
  ),
};
