import UnderlineHoverText, {
  type UnderlineHoverTextProps,
} from "@/animata/text/underline-hover-text";
import type { Meta, StoryFn } from "@/types/demo";

export default {
  title: "text/Underline hover text",
  component: UnderlineHoverText,
  argTypes: {
    text: { control: "text" },
    textColor: { control: "color" },
    hoverTextColor: { control: "color" },
    hoverColor: { control: "color" },
    fontSize: { control: "text" },
    fontWeight: { control: "text" },
    className: { control: "text" },
  },
} satisfies Meta<typeof UnderlineHoverText>;

const Template: StoryFn<UnderlineHoverTextProps> = (args) => <UnderlineHoverText {...args} />;

export const Primary = Template.bind({});
Primary.args = {
  text: "Hover over me",
};
