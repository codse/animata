import ConfirmationMessage from "@/animata/features/confirmation-message";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Features/Confirmation Message",
  component: ConfirmationMessage,
  argTypes: {},
} satisfies Meta<typeof ConfirmationMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    successMessage: "Process Successful",
    labelName: "Animata",
    labelMessage: `The Confirmation Message component is a sleek, animated UI element that displays a checkmark with a success message.
      It expands to reveal a personalized detailed description of the process.`,
  },
};
