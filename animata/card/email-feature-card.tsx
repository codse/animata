"use client";

const fields = [
  { label: "From", value: "you@example.com" },
  { label: "To", value: "recipient@example.com" },
  { label: "Subject", value: "The Pokemon I caught this week" },
];

const EmailCard = () => {
  return (
    <div className="group/email relative w-[420px] max-w-full rounded-4xl [corner-shape:squircle] bg-muted p-6 shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] transition-shadow duration-300 ease-in-out">
      <div className="relative flex flex-col gap-4 rounded-xl [corner-shape:squircle] border border-border bg-card p-6 text-card-foreground transition-transform duration-200 ease-in-out group-hover/email:scale-95">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold leading-tight">Send an Email</h2>
          <p className="text-[15px] text-muted-foreground">
            Fill out the details below to send an email.
          </p>
        </div>

        {fields.map((field) => (
          <div key={field.label} className="flex flex-col gap-1">
            <span className="text-[15px] font-medium">{field.label}</span>
            <p className="rounded-md border border-border bg-muted px-3 py-2 text-[15px]">
              {field.value}
            </p>
          </div>
        ))}

        <div className="flex flex-col gap-1">
          <span className="text-[15px] font-medium">Body</span>
          <p className="h-20 rounded-md border border-border bg-muted px-3 py-2 text-[15px]">
            I caught a Charmander, a Squirtle, and a Bulbasaur this week!
          </p>
        </div>

        <div className="flex size-9 cursor-pointer items-center justify-center self-end rounded-full bg-primary text-primary-foreground transition-colors duration-300 hover:bg-green-600 hover:text-white">
          <span aria-hidden="true">➤</span>
        </div>
      </div>

      <div className="absolute inset-0 flex items-center justify-center rounded-4xl [corner-shape:squircle] bg-green-500 text-white opacity-0 transition-opacity duration-300 group-hover/email:opacity-100 dark:bg-green-600">
        <div className="flex scale-0 transform items-center gap-2 transition-transform duration-300 group-hover/email:scale-100">
          <span className="text-lg font-semibold leading-tight">Email Sent! 🎉</span>
        </div>
      </div>
    </div>
  );
};

export default EmailCard;
