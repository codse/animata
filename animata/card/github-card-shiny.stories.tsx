import GithubCardShiny from "@/animata/card/github-card-shiny";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Github Card Shiny",
  component: GithubCardShiny,
  argTypes: {},
} satisfies Meta<typeof GithubCardShiny>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
