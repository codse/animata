import { motion } from "motion/react";
import type React from "react";

interface UserInfoProps {
  name: string;
  title: string;
  avatar: string;
}

interface NotificationCardProps {
  title: string;
  message: string;
  userInfo: UserInfoProps;
  RosettaLogo: React.FC;
}

const NotificationCard: React.FC<NotificationCardProps> = ({
  title,
  message,
  userInfo,
  RosettaLogo,
}) => {
  return (
    <div className="relative mb-28 w-[420px] max-w-full">
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm"
      >
        <div className="flex items-center gap-3">
          <RosettaLogo />
          <h4 className="text-[15px] font-semibold text-muted-foreground">{title}</h4>
        </div>
        <p className="mt-2 ml-11 text-[15px] font-medium text-foreground">{message}</p>
      </motion.div>

      <div className="flex justify-center">
        <motion.div
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: 80, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
          className="absolute -bottom-8 w-[60%] rounded-full bg-green-600 p-2 shadow-lg"
        >
          <div className="flex items-center gap-3">
            <img
              src={userInfo.avatar}
              alt={userInfo.name}
              className="size-10 rounded-full border-2 border-white"
            />
            <div>
              <h4 className="text-[15px] font-semibold leading-tight text-white">
                {userInfo.name}
              </h4>
              <p className="text-[13px] text-green-100">{userInfo.title}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default NotificationCard;
