import SurveyCard from "@/animata/features/survey-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Features/Survey Card",
  component: SurveyCard,
  argTypes: {},
} satisfies Meta<typeof SurveyCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    items: [
      {
        vote: 50,
        itemName: "Charmander",
      },
      {
        vote: 60,
        itemName: "Pikachu",
      },
      {
        vote: 20,
        itemName: "Squirtle",
      },
    ],
    surveyTitle: "Pokemon Survey ?",
  },
  render: (args) => <SurveyCard {...args} />,
};
