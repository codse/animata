-- One row per thing that pays for Pro (a subscription, or a one-time purchase), kept in step with
-- the payment provider's webhooks. An account has Pro while any of its rows has access.
create table licence (
  source text primary key,              -- the subscription id, or the purchase's transaction id
  user_id text not null references "user" ("id") on delete cascade,
  status text not null,                 -- active | trialing | past_due | paused | canceled | refunded
  customer_id text,                     -- payment provider customer
  subscription_id text,                 -- null for a one-time purchase
  transaction_id text,                  -- the latest transaction applied to this row
  period_ends_at text,                  -- ISO time, null when the licence does not renew
  event_at text not null,               -- occurred_at of the newest event applied, so older events never win
  updated_at text not null
);
create index licence_user_idx on licence (user_id);
create index licence_customer_idx on licence (customer_id);
create index licence_subscription_idx on licence (subscription_id);

-- Each webhook event is applied once.
create table payment_event (
  event_id text primary key,
  type text not null,
  received_at text not null
);

-- Pro tokens: only the SHA-256 hash is stored; the token is shown once.
create table pro_token (
  id text primary key,
  user_id text not null references "user" ("id") on delete cascade,
  name text not null,
  hash text not null unique,
  hint text not null,                   -- last 4 characters, to tell tokens apart
  created_at text not null,
  expires_at text,
  last_used_at text,
  revoked_at text
);
create index pro_token_user_idx on pro_token (user_id);

-- Requests per token per hour window.
create table token_rate (
  token_id text not null,
  window text not null,                 -- e.g. 2026-12-14T10
  count integer not null,
  primary key (token_id, window)
);
