import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface ConfirmationMessageProps {
  /**
   * The message to appear in green box when the process will be successfully completed.
   */
  successMessage: string;

  /**
   * The name of the organization/bot who performs the operations.
   */
  labelName: string;

  /**
   * The brief about the process/text/output.
   */
  labelMessage: string;

  /**
   * Class name for the background element.
   */
  backgroundClassName?: string;

  /**
   * Class name for the container element.
   */
  containerClassName?: string;
}

export default function ConfirmationMessage({
  successMessage = "Process Successful",
  labelName = "Animata",
  labelMessage,
  backgroundClassName,
  containerClassName,
}: ConfirmationMessageProps) {
  return (
    <div
      className={cn(
        "storybook-fix group flex items-center justify-center py-24",
        containerClassName,
      )}
    >
      <div
        className={cn(
          "absolute inset-0 -z-10 h-full w-full items-center bg-linear-to-r from-teal-100 to-green-300 dark:from-teal-950 dark:to-green-900",
          backgroundClassName,
        )}
      />

      {/* Parent Container for message */}
      <div className="flex h-64 max-w-lg flex-col items-center justify-center">
        <div className="flex h-20 items-center justify-center overflow-hidden rounded-full bg-green-800">
          {/* Checkmark */}
          <div className="z-10 flex h-20 w-20 flex-col content-center items-center justify-center rounded-full bg-green-800 text-[34px] text-white">
            {" "}
            {/* Adjusted size */}
            &#10003;
          </div>

          {/* Expanding green box with sliding text */}
          <motion.div
            className="z-0 flex h-20 overflow-hidden rounded-full bg-green-800"
            initial={{ width: "0rem" }}
            animate={{ width: "12rem" }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            <motion.div
              className="flex items-center text-nowrap pr-6 text-lg font-medium text-white"
              initial={{ x: -1000, zIndex: -10 }}
              animate={{ x: 0, zIndex: 1 }}
              transition={{ duration: 1.0, delay: 0.3 }}
            >
              {successMessage}
            </motion.div>
          </motion.div>
        </div>

        {/* Container to control height animation */}
        <motion.div
          className="relative flex h-fit w-[600px] max-w-lg overflow-hidden"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.5 }}
        >
          {/* Message box */}
          <div className="my-4 flex h-fit w-full gap-4 rounded-xl border bg-card/90 p-6 shadow-lg backdrop-blur-md">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-green-800 text-[15px] font-medium text-white">
              {labelName[0]}
            </div>
            <div className="flex flex-col gap-1 text-card-foreground">
              <p className="text-lg font-semibold leading-tight">{labelName}</p>
              <motion.p
                className="max-w-[390px] truncate text-wrap text-[15px] text-muted-foreground"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2, duration: 0.9 }}
              >
                {labelMessage.length > 200 ? `${labelMessage.slice(0, 199)}...` : labelMessage}
              </motion.p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
