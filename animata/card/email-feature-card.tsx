"use client";

const EmailCard = () => {
  return (
    <div className="group/email relative w-full max-w-lg rounded-xl border border-border bg-muted p-6 shadow-sm backdrop-blur-sm transition-shadow duration-300 ease-in-out">
      {/* Upper card */}
      <div className="relative flex flex-col gap-4 rounded-lg border border-border bg-card p-6 text-card-foreground transition-transform duration-200 ease-in-out group-hover/email:scale-95">
        <h2 className="text-xl font-semibold">Send an Email</h2>
        <p className="text-base text-muted-foreground">
          Fill out the details below to send an email.
        </p>

        {/* From Email (Static) */}
        <div className="flex flex-col">
          <span className="font-medium">From</span>
          <p className="mt-1 rounded-md border border-border bg-muted p-2">you@example.com</p>
        </div>

        {/* To Email (Static) */}
        <div className="flex flex-col">
          <span className="font-medium">To</span>
          <p className="mt-1 rounded-md border border-border bg-muted p-2">recipient@example.com</p>
        </div>

        {/* Subject (Static) */}
        <div className="flex flex-col">
          <span className="font-medium">Subject</span>
          <p className="mt-1 rounded-md border border-border bg-muted p-2">
            The Pokemon I caught this week
          </p>
        </div>

        {/* Body (Static) */}
        <div className="flex flex-col">
          <span className="font-medium">Body</span>
          <p className="mt-1 h-24 rounded-md border border-border bg-muted p-2">
            I caught a Charmander, a Squirtle, and a Bulbasaur this week!
          </p>
        </div>

        {/* Send Button (Static, purely for aesthetic purposes) */}
        <div className="mt-4 self-end cursor-pointer rounded-full bg-primary p-2 text-primary-foreground transition-colors duration-300 hover:bg-green-600 hover:text-white">
          <span aria-hidden="true">➤</span>
        </div>
      </div>

      {/* Hover Celebration Animation */}
      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-green-500 text-white opacity-0 group-hover/email:opacity-100 transition-opacity duration-300">
        <div className="flex items-center gap-2 transform scale-0 group-hover/email:scale-100 transition-transform duration-300">
          <span className="text-2xl font-semibold">Email Sent! 🎉</span>
        </div>
      </div>
    </div>
  );
};

export default EmailCard;
