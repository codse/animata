import type { Meta, StoryObj } from "@storybook/react";
import AnimatedFollowButton from "@/animata/button/animated-follow-button";

const meta: Meta<typeof AnimatedFollowButton> = {
  title: "Button/Animated Follow Button",
  component: AnimatedFollowButton,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    initialText: { control: "text" },
    changeText: { control: "text" },
    className: { control: "text" },
    changeTextClassName: { control: "text" },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    initialText: "Follow",
    changeText: "Following!",
    className: "bg-green-600 text-white dark:bg-green-500 dark:text-green-950",
    changeTextClassName: "bg-green-900 text-green-50 dark:bg-green-200 dark:text-green-900",
    animationType: "up-to-down",
  },
  render: (args) => (
    <div className="flex h-40 items-center justify-center">
      <AnimatedFollowButton {...args} />
    </div>
  ),
};

export const DifferentAnimations: Story = {
  args: {},
  render: () => {
    const buttons = [
      {
        initialText: "Default",
        changeText: "Up To Down",
        animationType: "up-to-down" as const,
        className: "bg-blue-100 text-blue-600",
        changeTextClassName: "bg-blue-600 text-blue-100",
      },
      {
        initialText: "Click Me",
        changeText: "Down To Up",
        animationType: "down-to-up" as const,
        className: "bg-zinc-100 text-zinc-600",
        changeTextClassName: "bg-zinc-600 text-zinc-100",
      },
      {
        initialText: "Click Me",
        changeText: "Zoom In",
        animationType: "zoom-in" as const,
        className: "bg-red-100 text-red-600",
        changeTextClassName: "bg-red-600 text-red-100",
      },
    ];

    return (
      <div className="grid grid-cols-3 gap-6 h-60 w-full items-center justify-center">
        {buttons.map(
          ({ initialText, changeText, animationType, className, changeTextClassName }) => (
            <AnimatedFollowButton
              key={animationType}
              className={className}
              changeTextClassName={changeTextClassName}
              initialText={<span className="inline-flex items-center">{initialText}</span>}
              changeText={<span className="inline-flex items-center">{changeText}</span>}
              animationType={animationType}
            />
          ),
        )}
      </div>
    );
  },
};
