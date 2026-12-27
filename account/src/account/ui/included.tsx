/** What a purchase of Animata Pro contains: every component with its picture and a link to its page,
 * then how the code reaches the buyer. */
import { legalConfig } from "@/config/legal";
import { type SiteMediaName, siteMedia } from "@/lib/site-media";
import { cn } from "@/lib/utils";
import { focusRing, textLink } from "./controls.tsx";
import { slats } from "./slats/slats.tsx";

/** The scheduling components on animata.design, the whole app first. Add a new one here, with a
 * light and a dark picture in storage (`account/scheduling/<id>-<theme>.webp`). */
export const scheduling = [
  {
    id: "booking-app",
    name: "Booking App",
    description:
      "A whole appointment app, shown as a barber shop: calendar, customers, team, services, reports, booking page and settings. It is made from the parts below, and each of them also installs on its own.",
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Day, week, month and list views for a team. Drag a visit to move it.",
  },
  {
    id: "calendar-timeline",
    name: "Calendar Timeline",
    description: "A row for each room, chair or person, for bookings that last hours or weeks.",
  },
  {
    id: "booking-page",
    name: "Booking Page",
    description: "The page customers book on: pick a service, then a free time.",
  },
  {
    id: "booking",
    name: "Booking",
    description: "A form for staff that only offers times that work.",
  },
  {
    id: "visit-panel",
    name: "Visit Panel",
    description: "Everything about one appointment, from booked to paid.",
  },
  {
    id: "checkout",
    name: "Checkout",
    description: "Services, products, a discount, a tip and the deposit already paid.",
  },
  {
    id: "customer-list",
    name: "Customer List",
    description: "Find a customer, their notes, their visits and what they have spent.",
  },
  {
    id: "team-schedule",
    name: "Team Schedule",
    description: "Who works when, who is off, and who does which service.",
  },
  {
    id: "service-list",
    name: "Service List",
    description: "Services with lengths, prices and deposits, edited in the table.",
  },
  {
    id: "waiting-list",
    name: "Waiting List",
    description: "People who want a time when you are full, and the first one that fits.",
  },
  {
    id: "schedule-report",
    name: "Schedule Report",
    description: "What a week brought in, by person and by service.",
  },
  {
    id: "schedule-settings",
    name: "Schedule Settings",
    description: "Business hours, closed days and the rules for booking online.",
  },
];

const heading = "text-[28px] leading-[34px] font-semibold tracking-[-0.02em]";
const picture = "block aspect-5/4 h-auto w-full rounded-[4px] object-cover";

function SchedulingPicture({ id }: { id: string }) {
  // Only the picture for the current theme is shown, so only that one is loaded.
  return (["light", "dark"] as const).map((theme) => (
    <img
      key={theme}
      src={siteMedia(`account/scheduling/${id}-${theme}.webp` as SiteMediaName)}
      alt=""
      width={800}
      height={640}
      loading="lazy"
      decoding="async"
      className={cn(picture, theme === "light" ? "dark:hidden" : "hidden dark:block")}
    />
  ));
}

/** A component's name. The link covers its whole row, so the picture opens the page too. */
function PageLink({ href, name }: { href: string; name: string }) {
  return (
    <a
      href={href}
      className={cn(
        "rounded-[2px] font-semibold text-foreground underline decoration-muted-foreground/50 decoration-1 underline-offset-4 group-hover:decoration-foreground after:absolute after:inset-0",
        focusRing,
      )}
    >
      {name}
    </a>
  );
}

export function Included({ site }: { site: string }) {
  const [app, ...parts] = scheduling;
  return (
    <section className="mt-20 sm:mt-28">
      <h2 className={cn(heading, "mb-2")}>What you get</h2>
      <p className="max-w-[58ch] text-pretty text-muted-foreground">
        The source code of every component below, for websites and apps built with React and
        Tailwind CSS. Each name opens its page on animata.design, where you can try it before you
        buy.
      </p>

      <h3 className="mt-12 mb-5 text-[21px] leading-7 font-semibold">Scheduling</h3>
      {app && (
        <div className="group relative grid items-center gap-x-12 gap-y-4 md:grid-cols-2">
          <SchedulingPicture id={app.id} />
          <div>
            <PageLink href={`${site}/docs/scheduling/${app.id}`} name={app.name} />
            <p className="mt-1 max-w-[46ch] text-pretty text-muted-foreground">{app.description}</p>
          </div>
        </div>
      )}
      <ul className="mt-8 grid gap-x-12 gap-y-6 md:grid-cols-2">
        {parts.map(({ id, name, description }) => (
          <li
            key={id}
            className="group relative grid grid-cols-[120px_1fr] items-center gap-4 sm:grid-cols-[180px_1fr] sm:gap-5"
          >
            <div>
              <SchedulingPicture id={id} />
            </div>
            <div>
              <PageLink href={`${site}/docs/scheduling/${id}`} name={name} />
              <p className="mt-0.5 text-[15px] leading-[22px] text-pretty text-muted-foreground">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <h3 className="mt-16 mb-5 text-[21px] leading-7 font-semibold">Animated backgrounds</h3>
      <ul className="grid gap-x-12 gap-y-4 md:grid-cols-2">
        {slats.map(({ id, name, description }) => (
          <li key={id} className="group relative grid grid-cols-[80px_1fr] items-center gap-4">
            <img
              src={siteMedia(`account/slats/${id}.webp` as SiteMediaName)}
              alt=""
              width={720}
              height={576}
              loading="lazy"
              decoding="async"
              className={picture}
            />
            <div>
              <PageLink href={`${site}/docs/background/${id}`} name={name} />
              <p className="text-[15px] leading-[22px] text-pretty text-muted-foreground">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <h2 className={cn(heading, "mt-20 mb-5 sm:mt-28")}>How it reaches you</h2>
      <ol className="grid gap-x-12 gap-y-6 md:grid-cols-3">
        <li>
          <h3 className="font-semibold">Pay once</h3>
          <p className="mt-1 text-pretty text-muted-foreground">
            Paddle takes the payment and emails your receipt. Pro opens in your account right after.
          </p>
        </li>
        <li>
          <h3 className="font-semibold">Create a token</h3>
          <p className="mt-1 text-pretty text-muted-foreground">
            Your account makes a private token that lets your project download Pro code.
          </p>
        </li>
        <li className="min-w-0">
          <h3 className="font-semibold">Install the code</h3>
          <p className="mt-1 text-pretty text-muted-foreground">
            One command copies a component’s files into your project, where you can edit them:
          </p>
          <code className="mt-2 block [font-family:inherit]">
            npx shadcn@latest add{" "}
            <span className="whitespace-nowrap">@animata-pro/scheduling-calendar</span>
          </code>
        </li>
      </ol>

      <p className="mt-14 max-w-[70ch] text-[15px] leading-[22px] text-pretty text-muted-foreground">
        Animata Pro is made and sold by {legalConfig.legalName}. Questions before you buy? Write to{" "}
        <a href={`mailto:${legalConfig.email}`} className={textLink}>
          {legalConfig.email}
        </a>
        .
      </p>
    </section>
  );
}
